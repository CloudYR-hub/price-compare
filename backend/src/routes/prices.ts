import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { requireAdmin, requireAuth } from '../middleware/auth';
import {
  isIsoDate,
  isNonNegativeNumber,
  isPositiveInteger,
} from '../logic/validation';

const router = express.Router();

type PriceBody = {
  product_id?: unknown;
  shop_id?: unknown;
  price?: unknown;
  start_date?: unknown;
  end_date?: unknown;
  is_sale?: unknown;
};

// Adding a price is admin-only: this is how leaflet prices get in.
router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const body = req.body as PriceBody;

  if (!isPositiveInteger(body.product_id)) {
    res.status(400).json({ error: 'product_id must be a positive integer' });
    return;
  }

  if (!isPositiveInteger(body.shop_id)) {
    res.status(400).json({ error: 'shop_id must be a positive integer' });
    return;
  }

  if (!isNonNegativeNumber(body.price)) {
    res.status(400).json({ error: 'price must be a number of 0 or more' });
    return;
  }

  if (body.start_date !== undefined && !isIsoDate(body.start_date)) {
    res.status(400).json({ error: 'start_date must be a date as YYYY-MM-DD' });
    return;
  }

  if (
    body.end_date !== undefined &&
    body.end_date !== null &&
    !isIsoDate(body.end_date)
  ) {
    res.status(400).json({ error: 'end_date must be a date as YYYY-MM-DD, or null' });
    return;
  }

  if (body.is_sale !== undefined && typeof body.is_sale !== 'boolean') {
    res.status(400).json({ error: 'is_sale must be true or false' });
    return;
  }

  const productId = Number(body.product_id);
  const shopId = Number(body.shop_id);

  // Checked here so a bad id gives a clear 400 instead of a foreign key error.
  const exists = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM products WHERE id = $1) AS product_count,
       (SELECT COUNT(*) FROM shops WHERE id = $2) AS shop_count`,
    [productId, shopId],
  );

  if (Number(exists.rows[0].product_count) === 0) {
    res.status(400).json({ error: `Unknown product_id: ${productId}` });
    return;
  }

  if (Number(exists.rows[0].shop_count) === 0) {
    res.status(400).json({ error: `Unknown shop_id: ${shopId}` });
    return;
  }

  // COALESCE lets the database defaults apply when a field was left out.
  const result = await pool.query(
    `INSERT INTO prices (product_id, shop_id, price, start_date, end_date, is_sale)
     VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE), $5::date, COALESCE($6::boolean, FALSE))
     RETURNING *`,
    [
      productId,
      shopId,
      Number(body.price),
      body.start_date ?? null,
      body.end_date ?? null,
      body.is_sale ?? null,
    ],
  );

  res.status(201).json(result.rows[0]);
});

export default router;
