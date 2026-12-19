-- Fix the allowed-value lists on public.payments.
--
-- Two of the table's CHECK constraints were saved with stray spaces inside the
-- values:
--   payments_status_check          'capture d'  and  'disputed '
--   payments_payment_method_check  'in voice'
-- so a row could never be saved with status 'captured' (or 'disputed'), or
-- with payment method 'invoice'. The card payment functions mark a paid order
-- as 'captured', so this must be in place before payments are switched on.
--
-- Nothing else about the table changes: same columns, same row-level security
-- (on, with no policies, so only the service role can read or write it).

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_payment_method_check;

-- The table was empty when this was written. These keep the migration safe if
-- a row using one of the misspelled values has been added since.
UPDATE public.payments SET status = 'captured' WHERE status = 'capture d';
UPDATE public.payments SET status = 'disputed' WHERE status = 'disputed ';
UPDATE public.payments SET payment_method = 'invoice' WHERE payment_method = 'in voice';

ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check
  CHECK (status = ANY (ARRAY['pending', 'authorized', 'captured', 'refunded', 'failed', 'disputed']));

ALTER TABLE public.payments
  ADD CONSTRAINT payments_payment_method_check
  CHECK (payment_method = ANY (ARRAY['card', 'ach', 'check', 'cash', 'invoice']));
