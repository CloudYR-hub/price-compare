import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { unitPrice } from '../logic/unitPrice';
import {
  UNITS,
  isPositiveInteger,
  isPositiveNumber,
  isShortText,
  isValidUnit,
} from '../logic/validation';

const router = express.Router();

type ProductBody = {
  name?: unknown;
  size?: unknown;
  unit?: unknown;
  category?: unknown;
};

// Returns the cleaned-up product, or an error message to send back as 400.
function readProductBody(body: ProductBody):
  | { ok: true; name: string; size: number; unit: string; category: string }
  | { ok: false; error: string } {
  if (!isShortText(body.name)) {
    return { ok: false, error: 'name must be a non-empty string' };
  }

  if (!isPositiveNumber(body.size)) {
    return { ok: false, error: 'size must be a number greater than 0' };
  }

  if (!isValidUnit(body.unit)) {
    return { ok: false, error: `unit must be one of: ${UNITS.join(', ')}` };
  }

  if (!isShortText(body.category)) {
    return { ok: false, error: 'category must be a non-empty string' };
  }

  return {
    ok: true,
    name: body.name.trim(),
    size: Number(body.size),
    unit: body.unit,
    category: body.category.trim(),
  };
}

// "Current price" rule, in one place: only prices valid today, and for each shop
// the sale price wins over the regular one. DISTINCT ON keeps the first row of
// each group, which is why the ORDER BY lists is_sale DESC before price.
const CURRENT_PRICES_SQL = `
  SELECT DISTINCT ON (pr.product_id, pr.shop_id)
    pr.product_id,
    s.id   AS shop_id,
    s.name AS shop,
    pr.price,
    pr.is_sale,
    pr.start_date,
    pr.end_date
  FROM prices pr
  JOIN shops s ON s.id = pr.shop_id
  WHERE pr.start_date <= CURRENT_DATE
    AND (pr.end_date IS NULL OR pr.end_date >= CURRENT_DATE)
`;

type PriceRow = {
  product_id: number;
  shop_id: number;
  shop: string;
  price: string;
  is_sale: boolean;
  start_date: string;
  end_date: string | null;
};

// pg returns NUMERIC as strings ("1.19"), so convert before calculating.
function withUnitPrice(row: PriceRow, size: number) {
  const { product_id: _ignored, ...rest } = row;
  return { ...rest, unit_price: unitPrice(Number(row.price), size) };
}

// GET /api/products          -> products only
// GET /api/products?include=prices -> each product with today's price per shop
//
// The query string shapes the representation; the resource is the same either
// way. `include` is compared against a fixed value, never put into the SQL.
router.get('/', async (req: Request, res: Response) => {
  const include = req.query.include;

  if (include !== undefined && include !== 'prices') {
    res.status(400).json({ error: 'include supports only the value "prices"' });
    return;
  }

  const productsResult = await pool.query('SELECT * FROM products ORDER BY name');

  if (include !== 'prices') {
    res.json(productsResult.rows);
    return;
  }

  // Two queries in total, not one per product.
  const pricesResult = await pool.query(
    `${CURRENT_PRICES_SQL} ORDER BY pr.product_id, pr.shop_id, pr.is_sale DESC, pr.price ASC`,
  );

  const pricesByProduct = new Map<number, PriceRow[]>();

  for (const row of pricesResult.rows as PriceRow[]) {
    const existing = pricesByProduct.get(row.product_id);

    if (existing) {
      existing.push(row);
    } else {
      pricesByProduct.set(row.product_id, [row]);
    }
  }

  res.json(
    productsResult.rows.map((product) => {
      const size = Number(product.size);

      const prices = (pricesByProduct.get(product.id) ?? [])
        .map((row) => withUnitPrice(row, size))
        .sort((a, b) => Number(a.price) - Number(b.price));

      return { ...product, prices };
    }),
  );
});

router.get('/:id', async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({ error: 'Product id must be a positive integer' });
    return;
  }

  const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [id]);

  if (productResult.rows.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const pricesResult = await pool.query(
    `${CURRENT_PRICES_SQL}
       AND pr.product_id = $1
     ORDER BY pr.product_id, pr.shop_id, pr.is_sale DESC, pr.price ASC`,
    [id],
  );

  const product = productResult.rows[0];
  const size = Number(product.size);

  const prices = (pricesResult.rows as PriceRow[])
    .map((row) => withUnitPrice(row, size))
    .sort((a, b) => Number(a.price) - Number(b.price));

  res.json({ ...product, prices });
});

// ---- Admin only below this line ----

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const parsed = readProductBody(req.body as ProductBody);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const result = await pool.query(
    `INSERT INTO products (name, size, unit, category)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [parsed.name, parsed.size, parsed.unit, parsed.category],
  );

  const created = result.rows[0];

  // 201 Created, plus the URL of the new resource.
  res.status(201).location(`/api/products/${created.id}`).json(created);
});

// PUT replaces the whole product, so sending the same body twice gives the
// same result (idempotent).
router.put('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({ error: 'Product id must be a positive integer' });
    return;
  }

  const parsed = readProductBody(req.body as ProductBody);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const result = await pool.query(
    `UPDATE products
     SET name = $1, size = $2, unit = $3, category = $4
     WHERE id = $5
     RETURNING *`,
    [parsed.name, parsed.size, parsed.unit, parsed.category, id],
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  res.json(result.rows[0]);
});

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    res.status(400).json({ error: 'Product id must be a positive integer' });
    return;
  }

  // ON DELETE CASCADE in the schema removes that product's prices too.
  const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  // 204: deleted, and there is nothing left to send back.
  res.status(204).send();
});

export default router;
