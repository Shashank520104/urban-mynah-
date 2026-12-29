import { Product } from '../models/productModel';

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED';

export interface CustomerOrderDetails {
  name: string;
  email?: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
}

export interface PaymentOrderResult {
  success: boolean;
  mode?: 'live' | 'dev';
  keyId?: string;
  orderId?: string;
  amount?: number;
  currency?: string;
  message?: string;
}

export interface OrderRecord {
  id: string;
  userId?: string;
  customerDetails?: CustomerOrderDetails;
  items: { productId: string; name: string; price: number; quantity: number }[];
  totalAmount: number;
  paymentMethod: string;
  utrNumber?: string;
  paymentStatus: 'PENDING' | 'PENDING_VERIFICATION' | 'PAID';
  orderStatus: OrderStatus;
  createdAt: string;
}

export async function fetchProductsFromApi(): Promise<Product[] | null> {
  try {
    const response = await fetch(`${API_BASE}/products`);
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data.products) ? data.products : null;
  } catch {
    return null;
  }
}

export async function fetchUpiConfigApi(): Promise<{
  upiId: string;
  payeeName: string;
}> {
  try {
    const response = await fetch(`${API_BASE}/payments/upi-config`);
    if (response.ok) {
      const data = await response.json();
      if (data.upiId && data.payeeName) {
        return { upiId: data.upiId, payeeName: data.payeeName };
      }
    }
  } catch {}
  return { upiId: '7019061213@kotakbank', payeeName: 'Urban Mynah Studio' };
}

export async function forgotPasswordApi(
  email: string
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    return {
      success: Boolean(response.ok && data.success),
      message: data.message || 'Reset code requested.',
    };
  } catch {
    return {
      success: false,
      message: 'Unable to reach server. Please try again.',
    };
  }
}

export async function resetPasswordApi(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, newPassword }),
    });
    const data = await response.json();
    return {
      success: Boolean(response.ok && data.success),
      message: data.message || 'Password reset completed.',
    };
  } catch {
    return {
      success: false,
      message: 'Unable to reach server. Please try again.',
    };
  }
}

export async function createOrderApi(
  items: { productId: string; name: string; price: number; quantity: number }[],
  paymentMethod = 'UPI',
  customerDetails?: CustomerOrderDetails,
  paymentId?: string,
  utrNumber?: string
): Promise<{ ok: boolean; orderId?: string; message?: string }> {
  try {
    const token = localStorage.getItem('urban_mynah_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        items,
        paymentMethod,
        paymentId,
        utrNumber,
        customerDetails,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, message: data?.message };
    }
    const orderId =
      data?.order?.id || data?.order?._id || data?.data?.id || data?.id;
    return { ok: true, orderId };
  } catch {
    return { ok: false };
  }
}

export async function createPaymentOrderApi(
  amount: number
): Promise<PaymentOrderResult> {
  try {
    const response = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    return response.json();
  } catch {
    return { success: false, message: 'Payment service unavailable.' };
  }
}

export async function verifyPaymentApi(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature?: string;
}): Promise<{ success: boolean; verified?: boolean; paymentId?: string; message?: string }> {
  try {
    const response = await fetch(`${API_BASE}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.json();
  } catch {
    return { success: false, message: 'Payment verification failed.' };
  }
}

export async function fetchMyOrdersApi(token: string): Promise<OrderRecord[]> {
  try {
    const response = await fetch(`${API_BASE}/orders/my`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function fetchAllOrdersApi(token: string): Promise<OrderRecord[]> {
  try {
    const response = await fetch(`${API_BASE}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function updateOrderStatusApi(
  token: string,
  orderId: string,
  orderStatus: OrderStatus
): Promise<{ success: boolean; order?: OrderRecord; message?: string }> {
  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderStatus }),
    });
    return response.json();
  } catch {
    return { success: false, message: 'Network error.' };
  }
}

export async function verifyOrderPaymentApi(
  token: string,
  orderId: string
): Promise<{ success: boolean; order?: OrderRecord; message?: string }> {
  try {
    const response = await fetch(
      `${API_BASE}/orders/${orderId}/verify-payment`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.json();
  } catch {
    return { success: false, message: 'Network error.' };
  }
}

export interface CustomisationRecord {
  id: string;
  productName: string;
  category: string;
  details: Record<string, string>;
  note: string;
  status: string;
  createdAt: string;
}

export async function fetchCustomisationsApi(
  token: string
): Promise<CustomisationRecord[]> {
  try {
    const response = await fetch(`${API_BASE}/customisations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.customisations) ? data.customisations : [];
  } catch {
    return [];
  }
}

export async function updateCustomisationStatusApi(
  token: string,
  id: string,
  status: 'NEW' | 'IN_PROGRESS' | 'COMPLETED'
): Promise<{ success: boolean; customisation?: CustomisationRecord }> {
  try {
    const response = await fetch(`${API_BASE}/customisations/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    return response.json();
  } catch {
    return { success: false };
  }
}

export async function createCustomisationApi(payload: {
  productName: string;
  category: string;
  details: Record<string, string>;
  note: string;
}): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/customisations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export interface ProductReviewRecord {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export async function fetchProductReviewsApi(
  productId: string
): Promise<ProductReviewRecord[]> {
  try {
    const response = await fetch(`${API_BASE}/products/${productId}/reviews`);
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.reviews) ? data.reviews : [];
  } catch {
    return [];
  }
}

export async function submitProductReviewApi(
  token: string,
  productId: string,
  rating: number,
  comment: string
): Promise<{
  success: boolean;
  message?: string;
  review?: ProductReviewRecord;
  rating?: number;
  reviewsCount?: number;
}> {
  try {
    const response = await fetch(`${API_BASE}/products/${productId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rating, comment }),
    });
    return response.json();
  } catch {
    return { success: false, message: 'Network error.' };
  }
}

export async function subscribeNewsletterApi(email: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
