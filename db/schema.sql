CREATE TYPE unit_type AS ENUM ('kg', 'l', 'pcs');
CREATE TYPE user_role AS ENUM ('user', 'admin');

CREATE TABLE shops (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE products (
  id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     TEXT NOT NULL,
  size     NUMERIC(10, 3) NOT NULL CHECK (size > 0),
  unit     unit_type NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'user'
);

CREATE TABLE prices (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  shop_id    INTEGER NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
  price      NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date   DATE CHECK (end_date IS NULL OR end_date >= start_date),
  is_sale    BOOLEAN NOT NULL DEFAULT FALSE
);
