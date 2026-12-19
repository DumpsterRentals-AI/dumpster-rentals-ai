-- A narrow way for the booking browser to read back its own order.
--
-- Step 1 of 2 in closing the open read on public.orders. This step only adds
-- something; it takes nothing away, so it is safe to apply at any time, before
-- or after the site is updated.
--
-- Needs public.orders.checkout_token (20261219110000_order_checkout_token.sql).
--
-- order_brief(order id, order secret) returns that order's number and total,
-- and nothing else, and only when the secret matches the one the browser saved
-- with the order. A wrong secret, an unknown id and an order saved without a
-- secret all return no row. The site calls it right after saving an order (to
-- show the order number) and on the payment page.
--
-- It runs with its owner's rights (SECURITY DEFINER), because the public key
-- will no longer be able to read the table itself. search_path is emptied and
-- every name is written in full so nothing the caller sets can redirect it.

CREATE OR REPLACE FUNCTION public.order_brief(p_id uuid, p_token uuid)
RETURNS TABLE (order_number text, total_est numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT o.order_number, o.total_est
  FROM public.orders AS o
  WHERE o.id = p_id
    AND o.checkout_token = p_token;
$$;

COMMENT ON FUNCTION public.order_brief(uuid, uuid) IS
  'Order number and total for one order, only for a caller that sends the order''s checkout_token. The public (anon) role''s only way to read an order.';

REVOKE ALL ON FUNCTION public.order_brief(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.order_brief(uuid, uuid) TO anon, authenticated, service_role;

-- Let the API see the new function straight away.
NOTIFY pgrst, 'reload schema';
