-- Stop the public key from listing orders.
--
-- Step 2 of 2. APPLY THIS ONLY AFTER the site version that saves an order
-- without reading the table back is live (the one that calls order_brief).
-- The older site saved an order and read it back in one request; with this
-- applied that request is refused and booking on the older site breaks.
--
-- Before: the policy public_read_own_order let the public (anon) role read
-- every row of public.orders (USING (true)), limited to the columns id,
-- order_number and total_est. Anyone holding the site's public key could list
-- every order's id, number and total.
--
-- After: the public role can still place an order (its INSERT policy is not
-- touched) but can't read the table at all. Its one way to read an order is
-- public.order_brief(id, secret), added in 20261219120000_order_brief_lookup.sql.
--
-- Two locks are removed rather than one, so a later mistake with either does
-- not reopen the table: the row policy, and the column-level SELECT grants.
-- Revoking SELECT on the table also revokes it on each column.
--
-- Not touched: the authenticated role (it has no policy on this table and sees
-- no rows), the service role (used by the payment functions), and the anon
-- role's INSERT policy and grant.

DROP POLICY IF EXISTS public_read_own_order ON public.orders;

REVOKE SELECT ON public.orders FROM anon;

NOTIFY pgrst, 'reload schema';
