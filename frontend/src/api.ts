import type {
  BasketResponse,
  LoginResponse,
  Product,
  ProductDetail,
  ProductWithPrices,
  Shop,
} from './types';

// Follow the page's own protocol: an https page may not call an http API
// (the browser blocks it as mixed content).
const API_URL =
  import.meta.env.VITE_API_URL ?? `${window.location.protocol}//localhost:3000/api`;

// Carries the HTTP status code, so screens can react to 401 or 403 directly.
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      // This is what requireAuth on the server reads.
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  // 204 No Content (our DELETE) has no body to read.
  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      (data as { error?: string }).error ?? `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export function getCatalog(): Promise<ProductWithPrices[]> {
  return request<ProductWithPrices[]>('/products?include=prices');
}

export function getProducts(): Promise<Product[]> {
  return request<Product[]>('/products');
}

export function getProduct(id: number): Promise<ProductDetail> {
  return request<ProductDetail>(`/products/${id}`);
}

export function getShops(): Promise<Shop[]> {
  return request<Shop[]>('/shops');
}

export function compareBasket(
  items: { product_id: number; quantity: number }[],
): Promise<BasketResponse> {
  return request<BasketResponse>('/basket/compare', {
    method: 'POST',
    body: { items },
  });
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function register(
  email: string,
  password: string,
): Promise<{ user: { id: number; email: string; role: string } }> {
  return request('/auth/register', { method: 'POST', body: { email, password } });
}

export function createProduct(
  product: { name: string; size: number; unit: string; category: string },
  token: string,
): Promise<Product> {
  return request<Product>('/products', { method: 'POST', body: product, token });
}

export function createPrice(
  price: { product_id: number; shop_id: number; price: number; is_sale?: boolean },
  token: string,
): Promise<unknown> {
  return request<unknown>('/prices', { method: 'POST', body: price, token });
}

export function deleteProduct(id: number, token: string): Promise<void> {
  return request<void>(`/products/${id}`, { method: 'DELETE', token });
}

// The PDF is sent as the raw request body, so there is no form-data to build.
export type LeafletResult = {
  shop: string;
  detected_shop: string | null;
  shop_warning: string | null;
  valid_from: string | null;
  valid_until: string | null;
  products_read: number;
  products_created: number;
  prices_added: number;
  prices_already_known: number;
  skipped: { name: string; reason: string }[];
  usage?: { input_tokens: number; output_tokens: number };
};

// The shop is part of the URL: POST /api/shops/2/leaflets uploads a Rimi leaflet.
export async function uploadLeaflet(
  shopId: number,
  file: File,
  token: string,
): Promise<LeafletResult> {
  const response = await fetch(`${API_URL}/shops/${shopId}/leaflets`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/pdf',
      Authorization: `Bearer ${token}`,
    },
    body: file,
  });

  const data: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      response.status,
      (data as { error?: string }).error ?? `Nepavyko įkelti (${response.status})`,
    );
  }

  return data as LeafletResult;
}
