-- Development seed data. Runs after schema.sql on a fresh database.
-- Prices are made up but realistic. Not every product is in every shop (tests missing items in basket comparison).

INSERT INTO shops (name) VALUES
  ('Maxima'),
  ('Rimi'),
  ('Iki'),
  ('Lidl');

-- First admin account. Dev password: admin12345 (bcrypt hash below). Change it outside local dev.
INSERT INTO users (email, password_hash, role) VALUES
  ('admin@price-compare.local', '$2b$10$T1FHt94Iq5CL9ZjKp/4sKOvd7GztAMgSmOi6T/BLEI598j4cYxmD2', 'admin');

-- Sizes are always in kg, l or pcs (500 g = 0.5 kg).
INSERT INTO products (name, size, unit, category) VALUES
  ('Žemaitijos pienas 2,5%', 1, 'l', 'Pieno produktai'),
  ('Rokiškio grietinė 30%', 0.4, 'kg', 'Pieno produktai'),
  ('Varškė 9%', 0.5, 'kg', 'Pieno produktai'),
  ('Džiugas sūris 12 mėn.', 0.18, 'kg', 'Pieno produktai'),
  ('Sviestas 82%', 0.2, 'kg', 'Pieno produktai'),
  ('Kiaušiniai M dydžio', 10, 'pcs', 'Pieno produktai'),
  ('Batonas baltas', 0.5, 'kg', 'Duona'),
  ('Ruginė duona', 0.8, 'kg', 'Duona'),
  ('Bananai', 1, 'kg', 'Vaisiai ir daržovės'),
  ('Obuoliai Ligol', 1, 'kg', 'Vaisiai ir daržovės'),
  ('Bulvės', 2, 'kg', 'Vaisiai ir daržovės'),
  ('Pomidorai', 1, 'kg', 'Vaisiai ir daržovės'),
  ('Vištienos krūtinėlė', 1, 'kg', 'Mėsa'),
  ('Kiaulienos sprandinė', 1, 'kg', 'Mėsa'),
  ('Spagečiai', 0.5, 'kg', 'Bakalėja'),
  ('Ryžiai ilgagrūdžiai', 1, 'kg', 'Bakalėja'),
  ('Cukrus', 1, 'kg', 'Bakalėja'),
  ('Saulėgrąžų aliejus', 1, 'l', 'Bakalėja'),
  ('Malta kava', 0.5, 'kg', 'Gėrimai'),
  ('Mineralinis vanduo', 1.5, 'l', 'Gėrimai'),
  ('Coca-Cola', 1.5, 'l', 'Gėrimai');

-- Regular prices: valid from 1 Dec, no end date (end_date NULL = still valid).
-- Products and shops are matched by name, so this does not depend on generated ids.
INSERT INTO prices (product_id, shop_id, price, start_date, end_date, is_sale)
SELECT p.id, s.id, v.price, v.start_date, v.end_date, v.is_sale
FROM (VALUES
  ('Žemaitijos pienas 2,5%', 'Maxima', 1.19, DATE '2026-12-01', NULL::date, FALSE),
  ('Žemaitijos pienas 2,5%', 'Rimi', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Žemaitijos pienas 2,5%', 'Iki', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Žemaitijos pienas 2,5%', 'Lidl', 1.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Rokiškio grietinė 30%', 'Maxima', 1.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Rokiškio grietinė 30%', 'Rimi', 1.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Rokiškio grietinė 30%', 'Iki', 1.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Varškė 9%', 'Maxima', 2.39, DATE '2026-12-01', NULL::date, FALSE),
  ('Varškė 9%', 'Rimi', 2.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Varškė 9%', 'Lidl', 2.19, DATE '2026-12-01', NULL::date, FALSE),
  ('Džiugas sūris 12 mėn.', 'Maxima', 3.39, DATE '2026-12-01', NULL::date, FALSE),
  ('Džiugas sūris 12 mėn.', 'Rimi', 3.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Džiugas sūris 12 mėn.', 'Iki', 3.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Sviestas 82%', 'Maxima', 2.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Sviestas 82%', 'Rimi', 2.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Sviestas 82%', 'Iki', 2.39, DATE '2026-12-01', NULL::date, FALSE),
  ('Sviestas 82%', 'Lidl', 2.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaušiniai M dydžio', 'Maxima', 2.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaušiniai M dydžio', 'Rimi', 2.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaušiniai M dydžio', 'Iki', 2.69, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaušiniai M dydžio', 'Lidl', 2.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Batonas baltas', 'Maxima', 0.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Batonas baltas', 'Rimi', 1.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Batonas baltas', 'Iki', 0.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Batonas baltas', 'Lidl', 0.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Ruginė duona', 'Maxima', 1.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Ruginė duona', 'Rimi', 1.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Ruginė duona', 'Iki', 1.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Ruginė duona', 'Lidl', 1.69, DATE '2026-12-01', NULL::date, FALSE),
  ('Bananai', 'Maxima', 1.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Bananai', 'Rimi', 1.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Bananai', 'Iki', 1.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Bananai', 'Lidl', 1.39, DATE '2026-12-01', NULL::date, FALSE),
  ('Obuoliai Ligol', 'Maxima', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Obuoliai Ligol', 'Rimi', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Obuoliai Ligol', 'Iki', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Obuoliai Ligol', 'Lidl', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Bulvės', 'Maxima', 1.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Bulvės', 'Rimi', 1.69, DATE '2026-12-01', NULL::date, FALSE),
  ('Bulvės', 'Iki', 1.69, DATE '2026-12-01', NULL::date, FALSE),
  ('Bulvės', 'Lidl', 1.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Pomidorai', 'Maxima', 2.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Pomidorai', 'Rimi', 3.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Pomidorai', 'Iki', 3.19, DATE '2026-12-01', NULL::date, FALSE),
  ('Pomidorai', 'Lidl', 2.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Vištienos krūtinėlė', 'Maxima', 6.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Vištienos krūtinėlė', 'Rimi', 6.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Vištienos krūtinėlė', 'Iki', 6.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Vištienos krūtinėlė', 'Lidl', 6.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaulienos sprandinė', 'Maxima', 6.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaulienos sprandinė', 'Iki', 7.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Kiaulienos sprandinė', 'Lidl', 6.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Spagečiai', 'Maxima', 1.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Spagečiai', 'Rimi', 1.19, DATE '2026-12-01', NULL::date, FALSE),
  ('Spagečiai', 'Iki', 1.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Spagečiai', 'Lidl', 1.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Ryžiai ilgagrūdžiai', 'Maxima', 1.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Ryžiai ilgagrūdžiai', 'Rimi', 2.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Ryžiai ilgagrūdžiai', 'Iki', 1.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Ryžiai ilgagrūdžiai', 'Lidl', 1.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Cukrus', 'Maxima', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Cukrus', 'Rimi', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Cukrus', 'Iki', 1.29, DATE '2026-12-01', NULL::date, FALSE),
  ('Cukrus', 'Lidl', 1.19, DATE '2026-12-01', NULL::date, FALSE),
  ('Saulėgrąžų aliejus', 'Maxima', 2.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Saulėgrąžų aliejus', 'Rimi', 2.59, DATE '2026-12-01', NULL::date, FALSE),
  ('Saulėgrąžų aliejus', 'Iki', 2.69, DATE '2026-12-01', NULL::date, FALSE),
  ('Saulėgrąžų aliejus', 'Lidl', 2.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Malta kava', 'Maxima', 7.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Malta kava', 'Rimi', 7.49, DATE '2026-12-01', NULL::date, FALSE),
  ('Malta kava', 'Iki', 6.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Mineralinis vanduo', 'Maxima', 0.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Mineralinis vanduo', 'Rimi', 0.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Mineralinis vanduo', 'Iki', 0.89, DATE '2026-12-01', NULL::date, FALSE),
  ('Mineralinis vanduo', 'Lidl', 0.79, DATE '2026-12-01', NULL::date, FALSE),
  ('Coca-Cola', 'Maxima', 1.99, DATE '2026-12-01', NULL::date, FALSE),
  ('Coca-Cola', 'Rimi', 2.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Coca-Cola', 'Iki', 2.09, DATE '2026-12-01', NULL::date, FALSE),
  ('Coca-Cola', 'Lidl', 1.79, DATE '2026-12-01', NULL::date, FALSE)
) AS v (product, shop, price, start_date, end_date, is_sale)
JOIN products p ON p.name = v.product
JOIN shops s ON s.name = v.shop;

-- Leaflet sales for one week. These overlap with the regular prices above:
-- during the sale week a product has TWO valid prices in that shop. Your queries must decide which one counts.
INSERT INTO prices (product_id, shop_id, price, start_date, end_date, is_sale)
SELECT p.id, s.id, v.price, v.start_date, v.end_date, v.is_sale
FROM (VALUES
  ('Žemaitijos pienas 2,5%', 'Maxima', 0.89, DATE '2026-12-14', DATE '2026-12-20', TRUE),
  ('Vištienos krūtinėlė', 'Rimi', 4.99, DATE '2026-12-14', DATE '2026-12-20', TRUE),
  ('Coca-Cola', 'Iki', 1.29, DATE '2026-12-14', DATE '2026-12-20', TRUE),
  ('Bananai', 'Lidl', 0.99, DATE '2026-12-14', DATE '2026-12-20', TRUE),
  ('Malta kava', 'Maxima', 4.99, DATE '2026-12-14', DATE '2026-12-20', TRUE),
  ('Sviestas 82%', 'Rimi', 1.79, DATE '2026-12-14', DATE '2026-12-20', TRUE)
) AS v (product, shop, price, start_date, end_date, is_sale)
JOIN products p ON p.name = v.product
JOIN shops s ON s.name = v.shop;
