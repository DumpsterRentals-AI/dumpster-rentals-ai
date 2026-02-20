# DumpsterRentals.AI Landing Page

## Overview

A modern, professional landing page for an AI-powered dumpster rental service featuring a green color scheme, inline quote form, and multiple informational sections.

## Sections (top to bottom)

### 1. Navbar

- White background with **DumpsterRentals.AI** logo in soft bright green #4ade80
- Navigation links: Dumpster Sizes, How It Works, FAQs, Contact
- Right side: outlined "Current Customers" button + filled green phone number button
- Sticky on scroll, mobile-responsive with hamburger menu

### 2. Hero Section

- Full-width dark green background
- Large white headline: _"The Smarter Way to Rent a Dumpster"_
- Subheadline: "Our AI-powered instant quote engine delivers complete transparency — so you always know exactly what you're paying. No hidden fees. Ever."
- Inline quote form with waste type checkboxes (General Waste, Yard Waste, Construction, Concrete/Brick, Dirt, Asphalt), zip code input, and green **"Get AI Quote"** CTA button

### 3. Why DumpsterRentals.AI

- Grey background with 3 white feature cards, each with an icon, title, and short description:
  - AI-Powered Quotes
  - Instant Online Booking
  - Transparent Flat-Rate Pricing

### 4. Dumpster Size Cards

- 4 cards (10, 20, 30, 40-yard) on grey background
- Each shows starting price, weight limit, rental period, and a green **SELECT** button

### 5. Service Area Section

- List of states served alongside a stylized US map graphic highlighting covered states

### 6. Reviews Section

- Carousel of 3 customer review cards with star ratings and testimonials
- Overall 4.8/5 rating badge
- Grey card backgrounds

### 7. CTA Banner

- **CTA Buttons:** `#4ade80` with dark (`#111111`) text — NOT white text
- Phone number + outlined "Book Online Now" button

### 8. Footer

- Dark green background, white text
- Navigation links, social icons
- Copyright © 2026 DumpsterRentals.AI

## Design System

- **Primary:** `#4ade80` (soft bright green — matches the button)
- **Secondary:** `#86efac` (lighter mint green)
- **Accent/Hover:** `#bbf7d0` (very light mint)
- Background: #f5f5f5 / Cards: #e8e8e8
- Text: #111111
- Clean, modern typography with good whitespace

## Technical Notes

- Fully static/frontend-only — no backend needed
- All sections scroll-linked from navbar anchors
- Mobile-responsive throughout
- Quote form is UI-only (no actual API call)
