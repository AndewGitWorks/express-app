import { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../prisma";

const router = Router();

function parsePositiveId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

router.get("/", async (_req, res) => {
  const customers = await prisma.customer.findMany({
    orderBy: { id: "desc" }
  });

  res.json(customers);
});

router.post("/", async (req, res) => {
  try {
    const { fullName, email, phone } = req.body as {
      fullName?: string;
      email?: string;
      phone?: string | null;
    };

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ message: "ФИО клиента обязательно" });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email клиента обязателен" });
    }

    const customer = await prisma.customer.create({
      data: {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || null
      }
    });

    res.status(201).json(customer);
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ message: "Клиент с таким email уже существует" });
    }

    res.status(500).json({ message: "Не удалось создать клиента" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор клиента" });
    }

    const { fullName, email, phone } = req.body as {
      fullName?: string;
      email?: string;
      phone?: string | null;
    };

    const data: {
      fullName?: string;
      email?: string;
      phone?: string | null;
    } = {};

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return res.status(400).json({ message: "ФИО клиента не может быть пустым" });
      }

      data.fullName = fullName.trim();
    }

    if (email !== undefined) {
      if (!email.trim()) {
        return res.status(400).json({ message: "Email клиента не может быть пустым" });
      }

      data.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      data.phone = phone?.trim() || null;
    }

    const customer = await prisma.customer.update({
      where: { id },
      data
    });

    res.json(customer);
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return res.status(404).json({ message: "Клиент не найден" });
      }

      if (error.code === "P2002") {
        return res.status(409).json({ message: "Клиент с таким email уже существует" });
      }
    }

    res.status(500).json({ message: "Не удалось обновить клиента" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);

    if (!id) {
      return res.status(400).json({ message: "Некорректный идентификатор клиента" });
    }

    await prisma.customer.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    console.error(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return res.status(404).json({ message: "Клиент не найден" });
      }

      if (error.code === "P2003") {
        return res.status(409).json({ message: "Нельзя удалить клиента, у которого есть заказы" });
      }
    }

    res.status(500).json({ message: "Не удалось удалить клиента" });
  }
});

export default router;
