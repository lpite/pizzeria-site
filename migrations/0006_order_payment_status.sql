ALTER TABLE "order" ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';

DO $$ BEGIN
  ALTER TABLE "order" ADD CONSTRAINT order_payment_status_check CHECK (payment_status IN ('unpaid', 'paid', 'failed'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
