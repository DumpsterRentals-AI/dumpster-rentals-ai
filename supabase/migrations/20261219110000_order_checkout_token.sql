-- A per-order secret for opening the card payment page.
--
-- The site's public key can list order ids (the SELECT policy on public.orders
-- is open, limited to the columns id, order_number and total_est). So an order
-- id alone must not be enough to open a Stripe payment page for that order: the
-- page shows the amount and is prefilled with the customer's email address.
--
-- The browser that places an order now makes a random value and saves it here
-- with the order. The order-checkout function opens a payment page only for a
-- request that sends the same value back.
--
-- Who can do what with this column:
--   * write once, at insert: the public (anon) role, through its existing
--     table-level INSERT. There is no UPDATE policy, so it can't be changed.
--   * read: the service role only. The anon role's SELECT is granted column by
--     column and this column is not in that list, so it can't be read back,
--     filtered on or sorted by with the public key. The authenticated role has
--     no policy on this table and sees no rows. Keep it that way: don't grant
--     SELECT on this column, or on the whole table, to anon.
--
-- Orders saved before this column existed have no secret and can't be paid
-- online; take payment for those another way.

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS checkout_token uuid;

COMMENT ON COLUMN public.orders.checkout_token IS
  'Secret set by the browser that placed the order. order-checkout opens a payment page only for a request that sends it back. Never expose to the anon role.';

-- Let the API see the new column straight away.
NOTIFY pgrst, 'reload schema';
