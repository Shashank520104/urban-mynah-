export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
}

export interface Order {
  id: string;
  userId?: string;
  customerDetails?: CustomerDetails;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: 'PENDING' | 'PAID';
  orderStatus: OrderStatus;
  createdAt: string;
}
