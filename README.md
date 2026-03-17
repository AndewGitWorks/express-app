Laboratory Work: TypeScript (Backend + Frontend) with Docker
Project Overview

This project implements a comprehensive order management system for handling products, customers, and orders. The application demonstrates full-stack development with TypeScript, containerized deployment, and inventory management logic.
Technology Stack
Backend

    Runtime: Node.js

    Framework: Express.js

    Language: TypeScript

    ORM: Prisma (with PostgreSQL)

    API Style: RESTful

Database

    Database System: PostgreSQL

    ORM Features: Migrations, type-safe queries, schema management

Frontend

    Framework: React 18

    Build Tool: Vite

    Language: TypeScript

    Styling: CSS Modules / standard CSS

    HTTP Client: Fetch API / Axios

Infrastructure

    Containerization: Docker

    Orchestration: Docker Compose

    Service Architecture: Multi-container setup with separate backend, frontend, and database services

Implemented Features
Core Functionality
1. Product Management (/api/products)

    Create new products with name, description, price, and stock quantity

    Retrieve product list with pagination support

    Get single product details by ID

    Update product information

    Delete products (with order history validation)

    Automatic stock tracking

2. Customer Management (/api/customers)

    Register new customers with contact information

    View customer list and details

    Update customer profiles

    Delete customers (with order history validation)

    Store customer order history

3. Order Management (/api/orders)

    Create orders with multiple products

    Update existing orders

    Cancel orders

    View order history

    Filter orders by status, date, or customer

Order Status Lifecycle

Orders follow a predefined status workflow:

    NEW: Initial state when order is created

    CONFIRMED: Order verified and accepted

    PAID: Payment received

    SHIPPED: Products dispatched

    COMPLETED: Order successfully delivered

    CANCELLED: Order terminated (stock returned)

Business Logic & Validation
Backend Validations

    Input data validation for all API endpoints

    Stock availability checks before order creation

    Customer existence verification

    Product existence and pricing validation

    Status transition rules enforcement

    Duplicate prevention mechanisms

Inventory Control System

The application implements sophisticated stock management:

On Order Creation:

    Verifies sufficient stock for all ordered items

    Atomically reduces product quantities

    Prevents overselling through transaction locking

    Rolls back changes if any part of the order fails

On Order Update:

    Recalculates stock based on quantity changes

    Handles partial updates and modifications

    Maintains data consistency through database transactions

    Validates new quantities against available stock

On Order Deletion/Cancellation:

    Automatically returns all items to inventory

    Updates stock quantities atomically

    Preserves order history with CANCELLED status

    Prevents modifications to completed orders

Docker Deployment
Prerequisites

    Docker Desktop (Windows/Mac) or Docker Engine (Linux)

    Docker Compose (included with Docker Desktop)

    Git (for cloning the repository)

    Minimum 4GB RAM allocated to Docker
