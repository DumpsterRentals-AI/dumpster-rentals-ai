-- Private reference tables for what a hauler charges and where it works.
--
-- Why: public.dra_pricing holds one sell price and one cost per ZIP, size and
-- project. It has no place for a hauler's own price list by kind of customer,
-- for the fees a hauler adds on top (delivery, per item, dry run and so on),
-- for the ZIPs a hauler covers, or for prices that follow a map zone rather
-- than a ZIP. These four tables hold that.
--
-- Nothing reads them yet. The site, pricing_public, dra_pricing and the quote
-- and payment functions are not touched.
--
-- Who can read them: the service role only. Two locks, so a later mistake with
-- one does not open them:
--   * row level security is on and there is no policy;
--   * the table grants a new public table gets by default are taken away from
--     the anon and authenticated roles.
-- The rows are a hauler's commercial terms. Don't add a policy or a grant for
-- anon, and don't commit the rows themselves to this repository: it is public.
--
-- Tier vocabulary (hauler_rate_cards.tier, hauler_fees.tier):
--   contractor  what the hauler charges commercial customers who rent often
--   retail      what the hauler charges a one-off homeowner
--   broker      what the hauler charges this platform; this is the real cost,
--               and the only tier that should ever feed dra_pricing.our_cost
--
-- Column names follow dra_pricing where the meaning is the same: size_yards,
-- tonnage_included, tonnage_overage_rate (per extra ton), rental_period_days,
-- rental_period_overage (per extra day). hauler_zones.per_ton_rate is a
-- different thing, so it has a different name: see the column.

CREATE TABLE IF NOT EXISTS public.hauler_rate_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hauler_id uuid NOT NULL REFERENCES public.haulers (id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('contractor', 'retail', 'broker')),
  -- The name the hauler gives the container, e.g. '12yd Masonry'.
  container text NOT NULL,
  size_yards numeric NOT NULL CHECK (size_yards > 0),
  -- What may go in it: 'mixed' for an ordinary container.
  material text NOT NULL DEFAULT 'mixed' CHECK (material IN ('mixed', 'masonry', 'asphalt')),
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  -- NULL means the hauler states no weight allowance for this container.
  tonnage_included numeric CHECK (tonnage_included >= 0),
  tonnage_overage_rate numeric(10, 2) CHECK (tonnage_overage_rate >= 0),
  rental_period_days integer CHECK (rental_period_days > 0),
  rental_period_overage numeric(10, 2) CHECK (rental_period_overage >= 0),
  -- The date the prices are known to be from, not the date they were loaded.
  effective_date date NOT NULL,
  -- Where the numbers came from: a document name, a call, a scrape.
  source text NOT NULL,
  -- False until someone has checked with the hauler that the numbers still hold.
  is_confirmed boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hauler_id, tier, size_yards, material, effective_date)
);

COMMENT ON TABLE public.hauler_rate_cards IS
  'A hauler''s own price list by customer tier. Private: service role only. Only tier = broker is a cost to this platform.';

CREATE TABLE IF NOT EXISTS public.hauler_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hauler_id uuid NOT NULL REFERENCES public.haulers (id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('contractor', 'retail', 'broker')),
  -- A short stable key, e.g. 'delivery', 'item_surcharge', 'dry_run'.
  fee_type text NOT NULL,
  amount numeric(10, 2) NOT NULL CHECK (amount >= 0),
  unit text NOT NULL CHECK (unit IN ('per_rental', 'per_container', 'per_item', 'per_event', 'per_ton', 'percent')),
  -- When the fee applies, in the hauler's own terms.
  note text,
  effective_date date NOT NULL,
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hauler_id, tier, fee_type, effective_date)
);

COMMENT ON TABLE public.hauler_fees IS
  'Fees a hauler adds on top of the container price. Private: service role only.';

CREATE TABLE IF NOT EXISTS public.hauler_service_zips (
  hauler_id uuid NOT NULL REFERENCES public.haulers (id) ON DELETE CASCADE,
  zip text NOT NULL CHECK (zip ~ '^[0-9]{5}$'),
  -- County and state as the hauler's own list gives them; not corrected.
  county text,
  state text,
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (hauler_id, zip)
);

CREATE INDEX IF NOT EXISTS hauler_service_zips_zip_idx ON public.hauler_service_zips (zip);

COMMENT ON TABLE public.hauler_service_zips IS
  'ZIPs a hauler says it covers. Separate from service_zip_codes, which is where this site takes orders. Private: service role only.';

CREATE TABLE IF NOT EXISTS public.hauler_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hauler_id uuid NOT NULL REFERENCES public.haulers (id) ON DELETE CASCADE,
  name text NOT NULL,
  -- Longitude and latitude (WGS 84), as drawn on the hauler's map.
  geom geometry(Polygon, 4326) NOT NULL,
  delivery_fee numeric(10, 2) CHECK (delivery_fee >= 0),
  -- Charged each time the container is hauled away.
  haul_fee numeric(10, 2) CHECK (haul_fee >= 0),
  rental_period_days integer CHECK (rental_period_days > 0),
  rental_period_overage numeric(10, 2) CHECK (rental_period_overage >= 0),
  -- Price per ton of the load. A zone includes no tons in its haul fee, so this
  -- is charged on every ton; it is not the per-extra-ton rate of a rate card.
  per_ton_rate numeric(10, 2) CHECK (per_ton_rate >= 0),
  -- Tons billed on every haul even when the load weighs less.
  tonnage_minimum numeric CHECK (tonnage_minimum >= 0),
  fuel_surcharge_pct numeric(5, 2) CHECK (fuel_surcharge_pct >= 0),
  -- False until it is known whose prices these are and that they still hold.
  is_confirmed boolean NOT NULL DEFAULT false,
  note text,
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hauler_id, name)
);

CREATE INDEX IF NOT EXISTS hauler_zones_geom_idx ON public.hauler_zones USING gist (geom);

COMMENT ON TABLE public.hauler_zones IS
  'Map zones a hauler prices by, with the terms for each. Private: service role only.';

ALTER TABLE public.hauler_rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hauler_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hauler_service_zips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hauler_zones ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hauler_rate_cards FROM anon, authenticated;
REVOKE ALL ON public.hauler_fees FROM anon, authenticated;
REVOKE ALL ON public.hauler_service_zips FROM anon, authenticated;
REVOKE ALL ON public.hauler_zones FROM anon, authenticated;

NOTIFY pgrst, 'reload schema';
