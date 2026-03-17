export const orderStatuses = [
  "NEW",
  "CONFIRMED",
  "PAID",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED"
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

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

export interface OrderItemDto {
  productId: number;
  quantity: number;
}

export interface CreateOrderDto {
  customerId: number;
  status: OrderStatus;
  items: OrderItemDto[];
}

export type UpdateOrderDto = Partial<CreateOrderDto>;
