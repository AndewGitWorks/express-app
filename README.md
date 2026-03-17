# Лабораторная: TypeScript (backend + frontend) с Docker

Проект реализует систему управления товарами, клиентами и заказами.

## Стек
- Backend: `Node.js + Express + TypeScript + Prisma`
- Database: `PostgreSQL`
- Frontend: `React + Vite + TypeScript`
- Инфраструктура: `Docker Compose`

## Что реализовано
- CRUD для товаров (`/api/products`)
- CRUD для клиентов (`/api/customers`)
- CRUD для заказов (`/api/orders`)
- Статусы заказов: `NEW`, `CONFIRMED`, `PAID`, `SHIPPED`, `COMPLETED`, `CANCELLED`
- Проверки данных на бэке
- Контроль остатков:
  - при создании заказа остаток уменьшается
  - при обновлении заказа остаток пересчитывается
  - при удалении заказа остаток возвращается

## Запуск через Docker

Требования: установленный Docker Desktop / Docker Engine.

```bash
docker compose up --build
```

После старта:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001/api`
- Healthcheck: `http://localhost:3001/api/health`

Остановка:
```bash
docker compose down
```

Полная очистка БД-тома:
```bash
docker compose down -v
```

## Локальный запуск без Docker (опционально)

### 1) Backend
```bash
cd backend
npm install
# Укажите DATABASE_URL в .env (PostgreSQL)
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

## Структура
- `backend/` - API + Prisma
- `frontend/` - UI на React + TypeScript
- `docker-compose.yml` - оркестрация сервисов
