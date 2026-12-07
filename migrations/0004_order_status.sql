ALTER TABLE "order" ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';

DO $$ BEGIN
  ALTER TABLE "order" ADD CONSTRAINT order_status_check CHECK (status IN ('new', 'preparing', 'delivering', 'done', 'cancelled'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
