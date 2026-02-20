

# Update All Dumpster Size Detail Pages

## What Changes

Update the `sizesData` object in `src/pages/DumpsterSizeDetail.tsx` to match the exact content provided for all 5 sizes. The dynamic `:size` route stays as-is -- just the data gets corrected.

## Data Updates

| Size | Dimensions | Price | Weight | Days | Related |
|------|-----------|-------|--------|------|---------|
| 10-yard | 13'L x 8'W x 3.5'H | $349+ | 2 tons | 7 | 15, 20 |
| 15-yard | 16'L x 8'W x 4'H | $399+ | 2.5 tons | 7 | 10, 20 |
| 20-yard | 22'L x 8'W x 3.5'H | $449+ | 3 tons | 10 | 15, 30 |
| 30-yard | 22'L x 8'W x 5.5'H | $549+ | 4 tons | 10 | 20, 40 |
| 40-yard | 22'L x 8'W x 8'H | $649+ | 5 tons | 14 | 30 only |

## Key Changes from Current

- **15-yard dimensions**: 13x8x5.5 changes to 16x8x4
- **15-yard subheadline**: updated to "The perfect middle ground for medium cleanouts."
- **20-yard subheadline**: updated to "Our most popular size for home and commercial projects."
- **40-yard related**: only links to 30-yard (currently links to 30 and 20)
- **What fits / What NOT lists**: updated to match the simpler lists provided (fewer items per list)
- **Descriptions**: updated to shorter "Best for" summaries

## Technical Details

### File: `src/pages/DumpsterSizeDetail.tsx`

- Update the `sizesData` record with corrected dimensions, descriptions, subheadlines, whatFits, and whatNot arrays for all 5 entries
- The SVG illustration, layout, QuoteForm integration, and related sizes navigation all remain unchanged
- No new files or route changes needed

