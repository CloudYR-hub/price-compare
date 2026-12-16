import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { env } from '../config/env';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { type CleanItem, LeafletDataError, checkLeaflet } from '../logic/leafletImport';
import { LeafletParseError, parseLeaflet } from '../logic/leafletParser';
import { isPositiveInteger } from '../logic/validation';

// mergeParams lets this router read :shopId from the path it is mounted on
// (/api/shops/:shopId/leaflets).
const router = express.Router({ mergeParams: true });

const MAX_PDF_BYTES = 25 * 1024 * 1024;

// Every PDF file begins with these five bytes. Checking the content itself
// matters because the Content-Type header is just a claim by the client.
const PDF_MAGIC = '%PDF-';

// The file arrives as the raw request body, so there is no multipart parsing to
// do. express.json() ignores it, because this is not application/json.
const readPdf = express.raw({ type: 'application/pdf', limit: MAX_PDF_BYTES });

router.post('/', requireAuth, requireAdmin, readPdf, async (req: Request, res: Response) => {
  const shopId = Number(req.params.shopId);

  if (!isPositiveInteger(shopId)) {
    res.status(400).json({ error: 'Shop id must be a positive integer' });
    return;
  }

  // The shop is chosen by the admin in the URL, not guessed from the page.
  const shopResult = await pool.query('SELECT id, name FROM shops WHERE id = $1', [shopId]);

  if (shopResult.rows.length === 0) {
    res.status(404).json({ error: 'Shop not found' });
    return;
  }

  const shop = shopResult.rows[0];

  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    // 415: we understood the request, but not this media type.
    res.status(415).json({ error: 'Send the file as an application/pdf request body' });
    return;
  }

  if (req.body.subarray(0, PDF_MAGIC.length).toString('latin1') !== PDF_MAGIC) {
    res.status(400).json({ error: 'That file is not a PDF' });
    return;
  }

  if (!env.anthropicApiKey) {
    res.status(503).json({
      error: 'PDF reading is not configured on the server (ANTHROPIC_API_KEY is missing)',
    });
    return;
  }

  let checked;
  let usage;

  try {
    const parsed = await parseLeaflet(req.body);
    usage = parsed.usage;
    checked = checkLeaflet(parsed.leaflet);
  } catch (caught: unknown) {
    if (caught instanceof LeafletParseError || caught instanceof LeafletDataError) {
      // 422: the file was fine, but we could not turn it into usable data.
      res.status(422).json({ error: caught.message });
      return;
    }

    throw caught;
  }

  // Everything below is one transaction: either the whole leaflet is saved,
  // or nothing is.
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let createdProducts = 0;
    let insertedPrices = 0;
    let duplicatePrices = 0;

    for (const item of checked.items) {
      const product = await findOrCreateProduct(client, item);

      if (product.created) {
        createdProducts += 1;
      }

      const added = await insertPrice(client, {
        productId: product.id,
        shopId: shop.id,
        item,
        startDate: checked.valid_from,
        endDate: checked.valid_until,
      });

      if (added) {
        insertedPrices += 1;
      } else {
        duplicatePrices += 1;
      }
    }

    await client.query('COMMIT');

    // A warning, not an error: the admin decides, we only point it out.
    const detected = checked.detected_shop;
    const looksLikeAnotherShop =
      detected !== null && !detected.toLowerCase().includes(shop.name.toLowerCase());

    res.status(201).json({
      shop: shop.name,
      detected_shop: detected,
      shop_warning: looksLikeAnotherShop
        ? `The leaflet looks like it is from "${detected}", but it was uploaded as "${shop.name}"`
        : null,
      valid_from: checked.valid_from,
      valid_until: checked.valid_until,
      products_read: checked.items.length,
      products_created: createdProducts,
      prices_added: insertedPrices,
      prices_already_known: duplicatePrices,
      skipped: checked.skipped,
      usage,
    });
  } catch (caught: unknown) {
    await client.query('ROLLBACK');
    throw caught;
  } finally {
    // Always give the connection back to the pool.
    client.release();
  }
});

type ProductRef = { id: number; created: boolean };

// Matched on name, size and unit together, so a 1 l carton never gets the price
// of a 0.5 l one.
async function findOrCreateProduct(
  client: { query: typeof pool.query },
  item: CleanItem,
): Promise<ProductRef> {
  const existing = await client.query(
    `SELECT id FROM products
     WHERE lower(name) = lower($1) AND size = $2 AND unit = $3`,
    [item.name, item.size, item.unit],
  );

  if (existing.rows.length > 0) {
    return { id: existing.rows[0].id, created: false };
  }

  const created = await client.query(
    `INSERT INTO products (name, size, unit, category)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [item.name, item.size, item.unit, 'Iš leidinio'],
  );

  return { id: created.rows[0].id, created: true };
}

// Returns true when a row was written, false when that exact price was already
// there (so uploading the same leaflet twice does not double the rows).
async function insertPrice(
  client: { query: typeof pool.query },
  args: {
    productId: number;
    shopId: number;
    item: CleanItem;
    startDate: string | null;
    endDate: string | null;
  },
): Promise<boolean> {
  const { productId, shopId, item, startDate, endDate } = args;

  const duplicate = await client.query(
    `SELECT id FROM prices
     WHERE product_id = $1
       AND shop_id = $2
       AND price = $3
       AND start_date = COALESCE($4::date, CURRENT_DATE)
       AND is_sale = $5`,
    [productId, shopId, item.price, startDate, item.is_sale],
  );

  if (duplicate.rows.length > 0) {
    return false;
  }

  await client.query(
    `INSERT INTO prices (product_id, shop_id, price, start_date, end_date, is_sale)
     VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE), $5::date, $6)`,
    [productId, shopId, item.price, startDate, endDate, item.is_sale],
  );

  return true;
}

export default router;
