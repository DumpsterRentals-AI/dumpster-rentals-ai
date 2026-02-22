

# Add JSON-LD LocalBusiness Structured Data

## What This Does
Adds a `<script type="application/ld+json">` tag to the homepage that outputs a **LocalBusiness** schema dynamically populated with the city name from `CityContext`. This helps search engines understand the business location and improves visibility in local search results for each satellite domain.

## Changes

### 1. New component: `src/components/LocalBusinessSchema.tsx`
- Renders an invisible `<script type="application/ld+json">` tag in the page
- Uses `useCity()` to inject the city and state into the schema
- Includes standard LocalBusiness fields:
  - `@type`: "LocalBusiness"
  - `name`: "DumpsterRentals.AI"
  - `description`: dynamically includes city name
  - `url`: current `window.location.origin`
  - `telephone`: "(888) 555-1234"
  - `email`: "support@dumpsterrentals.ai"
  - `address`: with `addressLocality` set to the dynamic city, `addressRegion` to "VA"
  - `areaServed`: the city name
  - `priceRange`: "$$"
  - `openingHours`: standard business hours

### 2. Update `src/pages/Index.tsx`
- Import and render `<LocalBusinessSchema />` inside the page component (it produces no visible output, just the JSON-LD script tag)

## SEO Impact
Each satellite domain will output its own unique structured data with the correct city, giving Google clear local signals per domain.

