# Simple Store frontend

React + Vite storefront and admin UI for the Laravel e-commerce project. The
Admin Statistics page loads its reports from the Laravel API; the other
storefront and admin screens retain their existing integration status.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The production bundle can be checked with `npm run build`.

## Screens

Customer pages include the product catalog and details, cart, checkout,
customer orders and order details, login, and registration. Admin pages include
the dashboard, statistics, product list and form, and order list and details.

Navigation uses hash-based routes. The statistics page is available at
`#/admin/statistics` to authenticated admins and requests all five statistics
endpoints from the backend.

## Admin Statistics API

Set `VITE_API_BASE_URL` to the Laravel server origin before starting Vite, for
example:

```sh
VITE_API_BASE_URL=http://localhost:8000 npm run dev
```

The page uses the existing Sanctum cookie-based API client. Its reporting
period filters, sales and order charts, inventory snapshot, and top-products
table are populated from API responses rather than sample statistics.
