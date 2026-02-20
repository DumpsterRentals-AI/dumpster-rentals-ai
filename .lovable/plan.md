# Dumpster Sizes Section Redesign

## What Changes

1. **Add 15-Yard size** as the second column (10, 15, 20, 30, 40) -- 5 cards total.
2. **Update all description copy** to the longer, detailed versions provided.
3. **Add line-art SVG illustrations** above each size name showing:
  - A 3/4 perspective roll-off dumpster outline in `#3ecf8e` green
  - Dimension arrows with labeled measurements
  - A small human silhouette for scale
4. **Update grid layout** to `lg:grid-cols-5` with responsive fallbacks: `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5`

## Updated Data


| Size    | &nbsp; | Weight   | &nbsp; | Dimensions      | &nbsp; | &nbsp; | &nbsp; | &nbsp; |
| ------- | ------ | -------- | ------ | --------------- | ------ | ------ | ------ | ------ |
| 10-Yard | &nbsp; | 2 tons   | &nbsp; | 12' x 8' x 3.5' | &nbsp; | &nbsp; | &nbsp; | &nbsp; |
| 15-Yard | &nbsp; | 2.5 tons | &nbsp; | 12' x 8' x 5.5' | &nbsp; | &nbsp; | &nbsp; | &nbsp; |
| 20-Yard | &nbsp; | 3 tons   | &nbsp; | 22' x 8' x 3.5' | &nbsp; | &nbsp; | &nbsp; | &nbsp; |
| 30-Yard | &nbsp; | 4 tons   | &nbsp; | 22' x 8' x 5.5' | &nbsp; | &nbsp; | &nbsp; | &nbsp; |
| 40-Yard | &nbsp; | 5 tons   | &nbsp; | 22' x 8' x 8'   | &nbsp; | &nbsp; | &nbsp; | &nbsp; |


## Technical Details

### File: `src/components/SizesSection.tsx`

- Update the `sizes` array to include all 5 entries with new descriptions and dimension data.
- Create an inline SVG component (`DumpsterIllustration`) that takes dimensions and renders:
  - A simplified 3/4 perspective dumpster outline (stroke only, `#3ecf8e`)
  - Dimension arrows with measurement text labels
  - A ~5'9" human silhouette for scale reference
  - The SVG scales proportionally -- taller dumpsters (40-yard at 8') show visibly taller relative to the person
- Place the illustration inside each card above the yard title.
- Update grid to `lg:grid-cols-5` with `max-w-6xl` to accommodate the 5th card.
- Replace the short `desc` with the full multi-sentence description, styled as a small paragraph.

No other files need changes.