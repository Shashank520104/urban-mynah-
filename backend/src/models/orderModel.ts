export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  email?: string;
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
  paymentId?: string;
  utrNumber?: string;
  paymentStatus: 'PENDING' | 'PENDING_VERIFICATION' | 'PAID';
  orderStatus: OrderStatus;
  createdAt: string;
}
