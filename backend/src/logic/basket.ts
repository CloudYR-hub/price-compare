export type BasketItem = {
  product_id: number;
  name: string;
  quantity: number;
};

export type Shop = {
  id: number;
  name: string;
};

export type CurrentPrice = {
  product_id: number;
  shop_id: number;
  price: number;
  is_sale: boolean;
};

export type BasketLine = {
  product_id: number;
  name: string;
  quantity: number;
  price: number;
  line_total: number;
  is_sale: boolean;
};

export type MissingItem = {
  product_id: number;
  name: string;
};

export type ShopBasket = {
  shop_id: number;
  shop: string;
  total: number;
  complete: boolean;
  found_count: number;
  missing: MissingItem[];
  lines: BasketLine[];
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function compareBasket(
  items: BasketItem[],
  shops: Shop[],
  prices: CurrentPrice[],
): ShopBasket[] {
  const results = shops.map((shop) => {
    const lines: BasketLine[] = [];
    const missing: MissingItem[] = [];
    let total = 0;

    for (const item of items) {
      const priceRow = prices.find(
        (row) => row.shop_id === shop.id && row.product_id === item.product_id,
      );

      if (!priceRow) {
        missing.push({ product_id: item.product_id, name: item.name });
        continue;
      }

      const line_total = round2(priceRow.price * item.quantity);
      total += line_total;

      lines.push({
        product_id: item.product_id,
        name: item.name,
        quantity: item.quantity,
        price: priceRow.price,
        line_total,
        is_sale: priceRow.is_sale,
      });
    }

    return {
      shop_id: shop.id,
      shop: shop.name,
      total: round2(total),
      complete: missing.length === 0,
      found_count: lines.length,
      missing,
      lines,
    };
  });

  results.sort((a, b) => {
    if (a.complete !== b.complete) {
      return a.complete ? -1 : 1;
    }
    return a.total - b.total;
  });

  return results;
}
