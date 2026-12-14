# Simple Store frontend

A static React + Vite storefront and admin UI using local sample data. No Laravel API calls or backend actions are configured.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The production bundle can be checked with `npm run build`.

## Screens

Customer pages include the product catalog and details, cart, checkout, customer orders and order details, login, and registration. Admin pages include the dashboard, product list and form, and order list and details.

Navigation uses hash-based routes, so the screens can be inspected without an added routing dependency. Search, filters, pagination, cart actions, form submissions, product actions, and order status controls are visual placeholders and do not save or submit data.
