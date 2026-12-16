import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { compareBasket, type BasketItem } from '../logic/basket';

const router = express.Router();

const MAX_ITEMS = 50;
const MAX_QUANTITY = 99;

type RawItem = {
  product_id?: unknown;
  quantity?: unknown;
};

router.post('/compare', async (req: Request, res: Response) => {
  const body = req.body as { items?: unknown };

  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: 'items must be a non-empty array' });
    return;
  }

  if (body.items.length > MAX_ITEMS) {
    res.status(400).json({ error: `A basket can hold at most ${MAX_ITEMS} items` });
    return;
  }

  const quantities = new Map<number, number>();

  for (const raw of body.items as RawItem[]) {
    const product_id = Number(raw?.product_id);
    const quantity = raw?.quantity === undefined ? 1 : Number(raw.quantity);

    if (!Number.isInteger(product_id) || product_id <= 0) {
      res.status(400).json({ error: 'Every item needs a product_id that is a positive integer' });
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_QUANTITY) {
      res.status(400).json({ error: `quantity must be an integer between 1 and ${MAX_QUANTITY}` });
      return;
    }

    if (quantities.has(product_id)) {
      res.status(400).json({ error: `product_id ${product_id} is listed twice` });
      return;
    }

    quantities.set(product_id, quantity);
  }

  const productIds = [...quantities.keys()];

  const productsResult = await pool.query(
    'SELECT id, name FROM products WHERE id = ANY($1::int[])',
    [productIds],
  );

  if (productsResult.rows.length !== productIds.length) {
    const found = new Set(productsResult.rows.map((row) => row.id));
    const unknown = productIds.filter((id) => !found.has(id));
    res.status(400).json({ error: `Unknown product id(s): ${unknown.join(', ')}` });
    return;
  }

  const items: BasketItem[] = productsResult.rows.map((row) => ({
    product_id: row.id,
    name: row.name,
    quantity: quantities.get(row.id) as number,
  }));

  const shopsResult = await pool.query('SELECT id, name FROM shops ORDER BY name');

  const pricesResult = await pool.query(
    `SELECT DISTINCT ON (pr.product_id, pr.shop_id)
       pr.product_id,
       pr.shop_id,
       pr.price,
       pr.is_sale
     FROM prices pr
     WHERE pr.product_id = ANY($1::int[])
       AND pr.start_date <= CURRENT_DATE
       AND (pr.end_date IS NULL OR pr.end_date >= CURRENT_DATE)
     ORDER BY pr.product_id, pr.shop_id, pr.is_sale DESC, pr.price ASC`,
    [productIds],
  );

  // pg returns NUMERIC as strings ("1.19"), so convert before calculating.
  const prices = pricesResult.rows.map((row) => ({
    product_id: row.product_id,
    shop_id: row.shop_id,
    price: Number(row.price),
    is_sale: row.is_sale,
  }));

  res.json({
    item_count: items.length,
    shops: compareBasket(items, shopsResult.rows, prices),
  });
});

export default router;
