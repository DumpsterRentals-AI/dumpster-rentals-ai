-- Enable end-to-end online ordering for the public (anon) website client.
--
-- The `orders` table already grants anon INSERT (policy `public_insert_orders`),
-- but two AFTER INSERT trigger functions write to RLS-protected tables while
-- running as the *calling* role (anon):
--   * log_order_initial_status() -> INSERT into order_status_history
--   * mark_quote_converted()     -> UPDATE quote_requests
-- Anon has no INSERT policy on order_status_history, so the whole INSERT fails
-- with "new row violates row-level security policy". Marking these trigger
-- functions SECURITY DEFINER lets them run with the owner's privileges (the
-- canonical Supabase pattern for trigger-side writes) without exposing those
-- tables to direct client writes. search_path is pinned for safety.

CREATE OR REPLACE FUNCTION public.log_order_initial_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.order_status_history (order_id, status, changed_by)
  VALUES (NEW.id, NEW.status, 'system');
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_quote_converted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NEW.quote_request_id IS NOT NULL THEN
    UPDATE public.quote_requests
    SET converted = true, order_id = NEW.order_number
    WHERE id = NEW.quote_request_id;
  END IF;
  RETURN NEW;
END;
$function$;

-- Security hardening: the previous `admin_all_contact_submissions` policy was
-- `FOR ALL TO public USING (true)`, which let anonymous visitors read every
-- contact submission (PII leak). The public site only ever INSERTs (kept via
-- `public_insert_contact_submissions`); management is restricted to
-- authenticated staff.
DROP POLICY IF EXISTS admin_all_contact_submissions ON public.contact_submissions;

CREATE POLICY "auth_manage_contact_submissions"
ON public.contact_submissions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
