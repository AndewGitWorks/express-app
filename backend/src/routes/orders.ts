import { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../prisma";
import { orderStatuses, type OrderStatus, type UpdateOrderDto } from "../types";

const router = Router();

class HttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type OrderDetails = Prisma.OrderGetPayload<{
  include: {
    customer: true;
    items: {
      include: {
        product: true;
      };
    };
  };
}>;

type ValidatedOrderItem = {
  productId: number;
  quantity: number;
};

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && orderStatuses.includes(value as OrderStatus);
}

function parsePositiveId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

function validateItems(items: unknown): { items?: ValidatedOrderItem[]; message?: string } {
  if (!Array.isArray(items) || items.length === 0) {
    return { message: "Список позиций заказа не может быть пустым" };
  }

  const validated: ValidatedOrderItem[] = [];
  const usedProductIds = new Set<number>();

  for (const item of items) {
    if (!item || typeof item !== "object") {
      return { message: "Некорректная позиция заказа" };
    }

    const { productId, quantity } = item as { productId?: number; quantity?: number };
    const safeProductId = Number(productId);
    const safeQuantity = Number(quantity);

    if (!Number.isInteger(safeProductId) || safeProductId <= 0) {
      return { message: "productId должен быть положительным целым числом" };
    }

    if (!Number.isInteger(safeQuantity) || safeQuantity <= 0) {
      return { message: "quantity должен быть положительным целым числом" };
    }

    if (usedProductIds.has(safeProductId)) {
      return { message: "Товар в заказе не должен повторяться" };
    }

    usedProductIds.add(safeProductId);
    validated.push({ productId: safeProductId, quantity: safeQuantity });
  }

  return { items: validated };
}

function toOrderResponse(order: OrderDetails) {
  return {
    ...order,
    total: Number(order.total.toString()),
    items: order.items.map((item) => ({
      ...item,
      price: Number(item.price.toString()),
      product: {
        ...item.product,
        price: Number(item.product.price.toString())
      }
    }))
  };
}

async function findProductsOrThrow(
  tx: Prisma.TransactionClient,
  items: ValidatedOrderItem[]
) {
  const productIds = items.map((item) => item.productId);

  const products = await tx.product.findMany({
    where: { id: { in: productIds } }
  });

  if (products.length !== productIds.length) {
    const existing = new Set(products.map((product) => product.id));
    const missing = productIds.find((id) => !existing.has(id));
    throw new HttpError(404, `Товар с id=${missing} не найден`);
  }

  return new Map(products.map((product) => [product.id, product]));
}

router.get("/", async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      customer: true,
      items: {
        include: {
          product: true
        }
      }
    },
    orderBy: { id: "desc" }
  });

  res.json(orders.map(toOrderResponse));
});

router.post("/", async (req, res) => {
  try {
    const { customerId, status, items } = req.body as {
      customerId?: number;
      status?: OrderStatus;
      items?: unknown;
    };

    const safeCustomerId = Number(customerId);

    if (!Number.isInteger(safeCustomerId) || safeCustomerId <= 0) {
      return res.status(400).json({ message: "customerId должен быть положительным целым числом" });
    }

    const safeStatus: OrderStatus = status ?? "NEW";

    if (!isOrderStatus(safeStatus)) {
      return res.status(400).json({ message: "Некорректный статус заказа" });
    }

    const itemValidation = validateItems(items);
    if (!itemValidation.items) {
      return res.status(400).json({ message: itemValidation.message });
    }
    const safeItems = itemValidation.items;

    const createdOrder = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: safeCustomerId } });
      if (!customer) {
        throw new HttpError(404, "Клиент не найден");
      }

      const productMap = await findProductsOrThrow(tx, safeItems);
      let total = new Prisma.Decimal(0);

      for (const item of safeItems) {
        const product = productMap.get(item.productId)!;

        if (product.stock < item.quantity) {
          throw new HttpError(400, `Недостаточный остаток товара \"${product.name}\"`);
        }

        await tx.product.update({
          where: { id: product.id },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        });

        total = total.plus(product.price.mul(item.quantity));
      }

      return tx.order.create({
        data: {
          customerId: safeCustomerId,
          status: safeStatus,
          total,
          items: {
            create: safeItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: productMap.get(item.productId)!.price
            }))
          }
        },
        include: {
          customer: true,
          items: {
            include: {
              product: true
            }
          }
        }
      });
    });

    res.status(201).json(toOrderResponse(createdOrder));
  } catch (error) {
    console.error(error);

    if (error instanceof HttpError) {
      return res.status(error.status).json({ message: error.message });
    }

    res.status(500).json({ message: "Не удалось создать заказ" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор заказа" });
    }

    const { customerId, status, items } = req.body as UpdateOrderDto & {
      items?: unknown;
    };

    if (customerId !== undefined && (!Number.isInteger(customerId) || customerId <= 0)) {
      return res.status(400).json({ message: "customerId должен быть положительным целым числом" });
    }

    if (status !== undefined && !isOrderStatus(status)) {
      return res.status(400).json({ message: "Некорректный статус заказа" });
    }

    let validatedItems: ValidatedOrderItem[] | undefined;
    if (items !== undefined) {
      const itemValidation = validateItems(items);
      if (!itemValidation.items) {
        return res.status(400).json({ message: itemValidation.message });
      }

      validatedItems = itemValidation.items;
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const currentOrder = await tx.order.findUnique({
        where: { id },
        include: {
          items: true
        }
      });

      if (!currentOrder) {
        throw new HttpError(404, "Заказ не найден");
      }

      const nextCustomerId = customerId ?? currentOrder.customerId;
      const nextStatus = status ?? currentOrder.status;

      const customer = await tx.customer.findUnique({ where: { id: nextCustomerId } });
      if (!customer) {
        throw new HttpError(404, "Клиент не найден");
      }

      if (!validatedItems) {
        return tx.order.update({
          where: { id },
          data: {
            customerId: nextCustomerId,
            status: nextStatus
          },
          include: {
            customer: true,
            items: {
              include: {
                product: true
              }
            }
          }
        });
      }

      for (const item of currentOrder.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      const productMap = await findProductsOrThrow(tx, validatedItems);
      let total = new Prisma.Decimal(0);

      for (const item of validatedItems) {
        const product = productMap.get(item.productId)!;

        if (product.stock < item.quantity) {
          throw new HttpError(400, `Недостаточный остаток товара \"${product.name}\"`);
        }

        await tx.product.update({
          where: { id: product.id },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        });

        total = total.plus(product.price.mul(item.quantity));
      }

      await tx.orderItem.deleteMany({
        where: {
          orderId: id
        }
      });

      await tx.orderItem.createMany({
        data: validatedItems.map((item) => ({
          orderId: id,
          productId: item.productId,
          quantity: item.quantity,
          price: productMap.get(item.productId)!.price
        }))
      });

      return tx.order.update({
        where: { id },
        data: {
          customerId: nextCustomerId,
          status: nextStatus,
          total
        },
        include: {
          customer: true,
          items: {
            include: {
              product: true
            }
          }
        }
      });
    });

    res.json(toOrderResponse(updatedOrder));
  } catch (error) {
    console.error(error);

    if (error instanceof HttpError) {
      return res.status(error.status).json({ message: error.message });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return res.status(404).json({ message: "Заказ не найден" });
    }

    res.status(500).json({ message: "Не удалось обновить заказ" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор заказа" });
    }

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: true
        }
      });

      if (!order) {
        throw new HttpError(404, "Заказ не найден");
      }

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      await tx.order.delete({
        where: { id }
      });
    });

    res.status(204).send();
  } catch (error) {
    console.error(error);

    if (error instanceof HttpError) {
      return res.status(error.status).json({ message: error.message });
    }

    res.status(500).json({ message: "Не удалось удалить заказ" });
  }
});

export default router;
