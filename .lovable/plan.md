# City-Aware Dynamic Content Injection

## What This Does

When someone visits your site through a satellite domain (e.g., `loudoundumpsterrental.com`), the homepage headline and page title will automatically update to mention that city. If they visit via the main domain (`dumpsterrentals.ai`) or any unknown domain (like the Lovable preview), it defaults to "Northern Virginia."

## How It Works

Since this is a React/Vite app (not Next.js), there's no `middleware.ts` available. Instead, we'll use a **React Context** that reads the browser's hostname at runtime and provides the city info to any component that needs it.

```text
Browser hostname (e.g., loudoundumpsterrental.com)
        |
        v
  CityContext reads window.location.hostname
        |
        v
  Looks up city in cityMap
        |
        v
  Falls back to "Northern Virginia" if not found
        |
        v
  HeroSection + document title update dynamically
```

## Changes

### 1. New file: `src/context/CityContext.tsx`

- Creates a React Context with a `useCity()` hook
- Contains the hostname-to-city mapping:
  - `loudoundumpsterrental.com` -> Loudoun County, VA
  - `leesburgdumpsters.com` -> Leesburg, VA
  - `herndondumpsterrental.com` -> Herndon, VA
  - `restondumpsterrental.com` -> Reston, VA
  - `centrevilledumpsterrental.com` -> Centreville, VA
  - `chantillydumpsterrental.com` -> Chantilly, VA
  - `fairfaxdumpster.com` -> Fairfax, VA
  - `tysonsdumpsterrental.com` -> Tysons, VA
  - `mcleandumpsterrental.com` -> McLean, VA
  - `viennadumpsterrental.com` -> Vienna, VA
  -  [roundhilldumpsterrental.com](http://roundhilldumpsterrental.com) ->  Round Hill, VA
  - [purcellvilledumpsterrental.com](http://purcellvilledumpsterrental.com) ->  Purcellville, VA
  - [haymarketdumpsterrental.com](http://haymarketdumpsterrental.com)  ->  Haymarket, VA
- Default: `{ city: "Northern Virginia", state: "VA" }`

### 2. Update `src/App.tsx`

- Wrap the app in `<CityProvider>` so all pages can access city data

### 3. Update `src/components/HeroSection.tsx`

- Use `useCity()` hook
- Change headline to: **"Dumpster Rental in {city}, VA -- Transparent Pricing, No Surprises"**

### 4. Update `src/pages/Index.tsx`

- Use `useCity()` hook
- Set `document.title` to: **"Dumpster Rental {city} | DumpsterRentals.AI"**

## Testing

- On the Lovable preview domain, you'll see "Northern Virginia" (the default) since it won't match any satellite domain
- Once satellite domains are pointed to the deployed site, each will show its respective city name