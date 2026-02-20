

# Connect Quote Form to Supabase

## Overview
Wire up the "GET A QUOTE" button to save the submission to `quote_requests`, check `service_zip_codes` for serviceability, and display either available dumpster sizes with real pricing from `pricing_public` or a "not serviced" message.

## User Flow

1. User selects waste type(s) and enters zip code
2. Clicks "Get a Quote"
3. Form validates (at least one waste type selected, valid 5-digit zip)
4. Inserts a row into `quote_requests` with `debris_type` (comma-joined waste types), `zip_code`, and `created_at` (auto-timestamp)
5. Queries `service_zip_codes` to check if zip exists
6. If NOT serviceable: shows a styled "Sorry, we don't service your area yet" message with a call-to-action to contact support
7. If serviceable: queries `pricing_public` for that zip to get available sizes and starting prices, then displays a results card showing each available dumpster size with its starting price and a link to the size detail page

## Technical Details

### File: `src/components/QuoteForm.tsx`

**Add imports:**
- `supabase` client
- `toast` from sonner for error feedback
- `Loader2` icon for loading state
- `Link` from react-router-dom for size links
- `CheckCircle`, `XCircle` from lucide-react

**Add state:**
- `loading: boolean` -- submission in progress
- `result: { serviceable: boolean; sizes?: Array<{ size_yards: number; min_price: number }> } | null` -- query result

**Submit handler (`handleSubmit`):**
1. Validate: zip is 5 digits, at least one waste type selected (show toast on error)
2. Set loading = true
3. Insert into `quote_requests`: `{ zip_code: zip, debris_type: selected.join(', ') }`
4. Query `service_zip_codes` where `zip = zipValue`
5. If no rows: set result to `{ serviceable: false }`
6. If rows exist: query `pricing_public` for that zip, group by `size_yards` with `MIN(sell_price)`, set result with available sizes
7. Set loading = false

**Results UI (rendered below the form when `result` is not null):**
- **Not serviceable:** Dark card with XCircle icon, "Sorry, we don't service your area yet" heading, suggestion to call (888) 555-1234 or email
- **Serviceable:** Dark card with CheckCircle icon, "Available Dumpster Sizes in [zip]" heading, grid of size cards each showing yard size, "Starting at $X", and a "View Details" link to `/dumpster-sizes/{size}-yard`

### No database changes needed
- `quote_requests` already has `zip_code` (required) and `debris_type` (nullable) columns, plus auto `created_at`
- `service_zip_codes` is already readable (no RLS)
- `pricing_public` is a view, already publicly readable
- `quote_requests` has a `public_insert_quote_requests` RLS policy allowing anonymous inserts

