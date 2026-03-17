import cors from "cors";
import express from "express";
import { prisma } from "./prisma";
import customersRouter from "./routes/customers";
import ordersRouter from "./routes/orders";
import productsRouter from "./routes/products";

const app = express();
const port = Number(process.env.PORT) || 3001;
const origin = process.env.CORS_ORIGIN;

app.use(
  cors({
    origin: origin ? origin.split(",").map((item) => item.trim()) : true
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/products", productsRouter);
app.use("/api/customers", customersRouter);
app.use("/api/orders", ordersRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ message: "Маршрут не найден" });
});

app.listen(port, () => {
  console.log(`API started on port ${port}`);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
