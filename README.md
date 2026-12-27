# shopbase-ecommerce

**ShopBase E-Commerce & Payment Platform** — full-stack online store with authentication, role-based access, cart, checkout and payment webhooks.

## Features
- **JWT authentication** with **RBAC** (customer / admin roles)
- Product catalogue with Redis-backed caching
- Shopping **cart** and **checkout** flow with order creation
- **Stripe** payment integration with **webhook** handling for payment confirmation
- Admin product management protected by role checks

## Tech Stack
- **MongoDB** — products, users, orders
- **Express + Node.js** — REST API backend (`server.js`)
- **React** — storefront frontend
- **Redis** — cart/session and catalogue cache
- **Stripe** — payments and webhooks (keys via environment variables only)

## API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/products` | List products |
| POST | `/api/products` | Create product (admin only) |
| GET | `/api/cart` | Get current cart |
| POST | `/api/cart` | Add item to cart |
| POST | `/api/checkout` | Create order + payment session |
| POST | `/api/webhooks/stripe` | Stripe webhook receiver |

## Run Instructions
```bash
npm install express jsonwebtoken
JWT_SECRET=change-me node server.js
# API on http://localhost:5000
```
Full setup also needs MongoDB, Redis, and `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` in the environment — never commit secrets.

## Notes
`server.js` is a small runnable Express version with in-memory data demonstrating JWT/RBAC middleware, cart, checkout and webhook structure. No API keys, passwords or personal data are included.
