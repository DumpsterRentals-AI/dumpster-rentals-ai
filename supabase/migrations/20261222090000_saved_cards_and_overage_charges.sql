-- Saved cards and extra charges (extra tons, extra days).
--
-- APPLY THIS BEFORE deploying the order-checkout, order-payment and
-- order-payment-webhook functions that save cards, and before order-overage.
-- It only adds two tables; nothing existing changes.
--
-- order_cards      one row per order: the card Stripe saved when the customer
--                  paid, and the extra-charge rates they were shown and agreed
--                  to on the payment page. No card number is stored here, only
--                  Stripe's references to the customer and card, the brand and
--                  the last four digits.
-- overage_charges  one row per extra charge made (or tried) against that card.
--
-- Who can do what: the service role only, the same as public.payments. Row
-- level security is on with no policies, and the public (anon) and signed-in
-- (authenticated) roles are given no rights at all. Keep it that way.

CREATE TABLE IF NOT EXISTS public.order_cards (
  order_id uuid PRIMARY KEY REFERENCES public.orders (id) ON DELETE RESTRICT,
  stripe_customer_id text NOT NULL,
  stripe_payment_method_id text NOT NULL,
  card_brand text,
  card_last4 text,
  -- The rates the customer agreed to. An extra charge is always worked out from these.
  ton_rate numeric(10, 2) CHECK (ton_rate > 0),
  day_rate numeric(10, 2) CHECK (day_rate > 0),
  tons_included numeric(10, 2),
  days_included numeric(10, 2),
  -- The exact words shown beside the Pay button, and when the customer paid.
  consent_text text NOT NULL,
  consented_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ton_rate IS NOT NULL OR day_rate IS NOT NULL)
);

COMMENT ON TABLE public.order_cards IS
  'The card Stripe saved for an order at checkout and the extra-charge terms the customer agreed to. Service role only.';

CREATE TABLE IF NOT EXISTS public.overage_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders (id) ON DELETE RESTRICT,
  -- Chosen by whoever asks for the charge. Asking twice with the same one charges once.
  request_id uuid NOT NULL UNIQUE,
  extra_tons numeric(6, 2) NOT NULL DEFAULT 0 CHECK (extra_tons >= 0),
  extra_days integer NOT NULL DEFAULT 0 CHECK (extra_days >= 0),
  ton_rate numeric(10, 2),
  day_rate numeric(10, 2),
  amount numeric(10, 2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'usd',
  -- 0 for the first charge of these extras on an order; 1, 2... only when a repeat was asked for by name.
  repeat_seq integer NOT NULL DEFAULT 0 CHECK (repeat_seq >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending', 'captured', 'failed'])),
  -- Stripe's payment reference (pi_...).
  processor_txn_id text,
  failure_code text,
  failure_message text,
  note text,
  captured_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (extra_tons > 0 OR extra_days > 0)
);

COMMENT ON TABLE public.overage_charges IS
  'Extra charges (extra tons, extra days) made to an order''s saved card. Service role only.';

CREATE INDEX IF NOT EXISTS overage_charges_order_id_idx ON public.overage_charges (order_id);

-- The last line of defence against charging the same extras twice: two charges
-- for the same order and the same extras cannot both be pending or collected,
-- even if two requests arrive at the same instant. A declined charge does not
-- count, so it can be tried again.
CREATE UNIQUE INDEX IF NOT EXISTS overage_charges_one_live_per_extras
  ON public.overage_charges (order_id, extra_tons, extra_days, repeat_seq)
  WHERE status <> 'failed';

ALTER TABLE public.order_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overage_charges ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.order_cards FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.overage_charges FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.order_cards TO service_role;
GRANT ALL ON public.overage_charges TO service_role;

NOTIFY pgrst, 'reload schema';
