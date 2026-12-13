import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { unitPrice } from '../logic/unitPrice';

const router = express.Router();


router.get('/', async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM products');
  res.json(result.rows);
});

router.get('/:id', async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Product id must be a positive integer' });
    return;
  }

  const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [id]);

  if (productResult.rows.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const pricesResult = await pool.query(
    `SELECT * FROM (
       SELECT DISTINCT ON (pr.shop_id)
         s.id AS shop_id,
         s.name AS shop,
         pr.price,
         pr.is_sale,
         pr.start_date,
         pr.end_date
       FROM prices pr
       JOIN shops s ON s.id = pr.shop_id
       WHERE pr.product_id = $1
         AND pr.start_date <= CURRENT_DATE
         AND (pr.end_date IS NULL OR pr.end_date >= CURRENT_DATE)
       ORDER BY pr.shop_id, pr.is_sale DESC, pr.price ASC
     ) AS current_prices
     ORDER BY price ASC`,
    [id],
  );

  const product = productResult.rows[0];

  const size = Number(product.size);

  const prices = pricesResult.rows.map((row) => ({
    ...row,
    unit_price: unitPrice(Number(row.price), size),
  }));

  res.json({
    ...product,
    prices,
  });
});

export default router;
