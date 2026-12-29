import { BadgeType, CategoryType, Product } from './productModel';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface NewProductInput {
  name: string;
  price: number;
  description: string;
  category: CategoryType;
  image?: string;
  tag?: BadgeType;
  dimensions?: string;
  materials?: string;
}

export function wakeUpBackendApi(): void {
  fetch(`${API_BASE_URL}/ping`).catch(() => {});
}

export async function fetchAllProductsApi(): Promise<Product[] | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${API_BASE_URL}/products`);
      const body = await res.json();
      if (res.ok && body.success && Array.isArray(body.products)) {
        return body.products as Product[];
      }
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  return null;
}

export async function publishProductApi(
  token: string,
  input: NewProductInput
): Promise<{ success: boolean; message?: string; data?: Product }> {
  const res = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function updateProductApi(
  token: string,
  id: string,
  updates: Partial<NewProductInput>
): Promise<{ success: boolean; message?: string; data?: Product }> {
  const res = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function uploadProductImageApi(
  token: string,
  file: File
): Promise<{ success: boolean; url?: string; message?: string }> {
  const formData = new FormData();
  formData.append('image', file);

  const res = await fetch(`${API_BASE_URL}/uploads/product-image`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return res.json();
}

export async function deleteProductApi(
  token: string,
  id: string
): Promise<{ success: boolean; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.json();
}
