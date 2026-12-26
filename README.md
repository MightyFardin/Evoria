# Evoria

Minimalist skincare product catalog, combo offers, and price list built with **React**, **Vite**, **Tailwind CSS**, **Supabase**, and **Cloudinary**.

> *Where Beauty Meets Elegance.*

## Routes

- `/` — Public skincare storefront (banner, combo offers, current offers, new arrivals, brands filter, grid/price-sheet views, WhatsApp & Messenger ordering).
- `/admin` — Full-page admin dashboard (Overview, Products, Combos, Contact & Social Links, Appearance for Header/Body/Footer, CSV/JSON Export).

## Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
VITE_WHATSAPP_NUMBER=8801XXXXXXXXX
```

## Database Setup

Run `supabase/schema.sql` in your Supabase SQL Editor to create the `products`, `combos`, and `site_settings` tables with RLS policies and grants.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
