export const orderStatuses = [
  "NEW",
  "CONFIRMED",
  "PAID",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED"
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: number;
  product: Product;
}

export interface Order {
  id: number;
  customerId: number;
  status: OrderStatus;
  total: number;
  createdAt: string;
  updatedAt: string;
  customer: Customer;
  items: OrderItem[];
}

export interface CreateProductDto {
  name: string;
  price: number;
  stock: number;
}

export type UpdateProductDto = Partial<CreateProductDto>;

export interface CreateCustomerDto {
  fullName: string;
  email: string;
  phone: string | null;
}

export type UpdateCustomerDto = Partial<CreateCustomerDto>;

export interface CreateOrderDto {
  customerId: number;
  status: OrderStatus;
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}

export type UpdateOrderDto = Partial<CreateOrderDto>;
