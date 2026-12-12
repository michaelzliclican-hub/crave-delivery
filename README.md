# Crave — Three-Sided Food Delivery Platform

A full-stack, Zomato-inspired food delivery web application for Metro Manila (`₱`) featuring:

- **Customer Portal**: Restaurant discovery, cuisine/rating/veg/delivery-time filters, dish customizations & paid add-ons, persistent cart, promo codes (`CRAVE20`, `FREEDEL`, `MANILA100`), rider tipping, simulated checkout (GCash, Maya, Card, COD), live Leaflet tracking map, and post-delivery reviews.
- **Restaurant Partner Dashboard**: Live incoming order queue (`Accept` / `Decline` / `Preparing` / `Ready for Pickup`), full menu CRUD with stock toggles, multi-branch switcher, and daily stats.
- **Delivery Rider Portal**: Online/Offline toggle, available jobs feed with distance & payout, job claiming, step-by-step delivery workflow with live GPS route simulation, and earnings summary.

## Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Leaflet (OpenStreetMap), Socket.IO Client
- **Backend (`server/`)**: Node.js, Express, TypeScript, SQLite (`better-sqlite3`), Socket.IO, JWT, bcryptjs, Zod

## Quick Start

```bash
npm install && npm --prefix server install && npm --prefix client install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API + Socket.IO: `http://localhost:4000`

## Demo Accounts (Password: `demo1234`)

| Role | Email |
| --- | --- |
| Customer | `maya@crave.ph` |
| Restaurant Partner (Manam) | `partner@manam.ph` |
| Delivery Rider | `kuya.jun@crave.ph` |

## Testing & Build

```bash
npm run test
npm run build
```

## Deployment

- **Frontend on Vercel**: Configured via `vercel.json` (`client/dist`). Set `VITE_API_URL` in your Vercel project environment variables to point to your deployed Express/Socket.IO backend URL.
- **Backend**: Deploy `server/` to a persistent Node host (e.g., Render, Railway, or Fly.io) to support SQLite persistence and WebSockets (`Socket.IO`).
