import type {
  CreateCustomerDto,
  CreateOrderDto,
  CreateProductDto,
  Customer,
  Order,
  Product,
  UpdateCustomerDto,
  UpdateOrderDto,
  UpdateProductDto
} from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {})
    },
    ...options
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.message || "Ошибка запроса");
  }

  return data as T;
}

export function getProducts() {
  return request<Product[]>("/products");
}

export function createProduct(payload: CreateProductDto) {
  return request<Product>("/products", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateProduct(id: number, payload: UpdateProductDto) {
  return request<Product>(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export async function deleteProduct(id: number) {
  await request<void>(`/products/${id}`, {
    method: "DELETE"
  });
}

export function getCustomers() {
  return request<Customer[]>("/customers");
}

export function createCustomer(payload: CreateCustomerDto) {
  return request<Customer>("/customers", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateCustomer(id: number, payload: UpdateCustomerDto) {
  return request<Customer>(`/customers/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export async function deleteCustomer(id: number) {
  await request<void>(`/customers/${id}`, {
    method: "DELETE"
  });
}

export function getOrders() {
  return request<Order[]>("/orders");
}

export function createOrder(payload: CreateOrderDto) {
  return request<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function updateOrder(id: number, payload: UpdateOrderDto) {
  return request<Order>(`/orders/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

export async function deleteOrder(id: number) {
  await request<void>(`/orders/${id}`, {
    method: "DELETE"
  });
}
