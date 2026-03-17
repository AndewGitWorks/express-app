import { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../prisma";

const router = Router();

function toProductResponse(product: {
  id: number;
  name: string;
  price: Prisma.Decimal;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...product,
    price: Number(product.price.toString())
  };
}

function parsePositiveId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

router.get("/", async (_req, res) => {
  const products = await prisma.product.findMany({
    orderBy: { id: "desc" }
  });

  res.json(products.map(toProductResponse));
});

router.post("/", async (req, res) => {
  try {
    const { name, price, stock } = req.body as {
      name?: string;
      price?: number;
      stock?: number;
    };

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Название товара обязательно" });
    }

    const safePrice = Number(price);
    if (!Number.isFinite(safePrice) || safePrice < 0) {
      return res.status(400).json({ message: "Цена должна быть числом не меньше 0" });
    }

    const safeStock = Number(stock);
    if (!Number.isInteger(safeStock) || safeStock < 0) {
      return res.status(400).json({ message: "Остаток должен быть целым числом не меньше 0" });
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        price: safePrice,
        stock: safeStock
      }
    });

    res.status(201).json(toProductResponse(product));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Не удалось создать товар" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор товара" });
    }

    const { name, price, stock } = req.body as {
      name?: string;
      price?: number;
      stock?: number;
    };

    const data: {
      name?: string;
      price?: number;
      stock?: number;
    } = {};

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: "Название товара не может быть пустым" });
      }

      data.name = name.trim();
    }

    if (price !== undefined) {
      if (typeof price !== "number" || Number.isNaN(price) || price < 0) {
        return res.status(400).json({ message: "Цена должна быть числом не меньше 0" });
      }

      data.price = price;
    }

    if (stock !== undefined) {
      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({ message: "Остаток должен быть целым числом не меньше 0" });
      }

      data.stock = stock;
    }

    const product = await prisma.product.update({
      where: { id },
      data
    });

    res.json(toProductResponse(product));
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return res.status(404).json({ message: "Товар не найден" });
      }
    }

    res.status(500).json({ message: "Не удалось обновить товар" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор товара" });
    }

    await prisma.product.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return res.status(404).json({ message: "Товар не найден" });
      }

      if (error.code === "P2003") {
        return res.status(409).json({
          message: "Нельзя удалить товар, который уже используется в заказах"
        });
      }
    }

    res.status(500).json({ message: "Не удалось удалить товар" });
  }
});

export default router;
