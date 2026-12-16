// The backend sends NUMERIC columns as strings ("1.19"), so price and size are
// strings here on purpose. Use Number(...) before doing any maths with them.

export type Unit = 'kg' | 'l' | 'pcs';

export type Product = {
  id: number;
  name: string;
  size: string;
  unit: Unit;
  category: string;
};

export type PriceRow = {
  shop_id: number;
  shop: string;
  price: string;
  is_sale: boolean;
  start_date: string;
  end_date: string | null;
  unit_price: number | null;
};

export type ProductDetail = Product & {
  prices: PriceRow[];
};

export type Shop = {
  id: number;
  name: string;
};

export type BasketLine = {
  product_id: number;
  name: string;
  quantity: number;
  price: number;
  line_total: number;
  is_sale: boolean;
};

export type ShopBasket = {
  shop_id: number;
  shop: string;
  total: number;
  complete: boolean;
  found_count: number;
  missing: { product_id: number; name: string }[];
  lines: BasketLine[];
};

export type BasketResponse = {
  item_count: number;
  shops: ShopBasket[];
};

export type AuthUser = {
  id: number;
  email: string;
  role: string;
};

export type LoginResponse = {
  token: string;
  user: AuthUser;
};

// GET /api/products?include=prices
export type ProductWithPrices = Product & {
  prices: PriceRow[];
};
