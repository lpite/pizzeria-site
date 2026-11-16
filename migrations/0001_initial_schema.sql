-- Initial schema migration generated from db/db.ts

CREATE TABLE IF NOT EXISTS city (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  hidden BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS pizzeria (
  id SERIAL PRIMARY KEY,
  city_id INTEGER NOT NULL REFERENCES city (id),
  address TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pizza (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  price NUMERIC NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "inFuture" BOOLEAN NOT NULL DEFAULT FALSE,
  "categoryId" INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS promo_code (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  uses_left INTEGER NOT NULL DEFAULT 0,
  discount_percent INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "order" (
  id SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phonenumber TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  sum NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_pizza (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES "order" (id),
  pizza_id INTEGER NOT NULL REFERENCES pizza (id),
  name TEXT NOT NULL,
  price NUMERIC NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  "phoneNumber" TEXT NOT NULL,
  name TEXT NOT NULL,
  text TEXT NOT NULL
);