# QuickMart — Full-Stack Shopping Platform

A modern, full-stack e-commerce platform built with:
- **Frontend**: React 18 + Vite + JavaScript (`lucide-react`, `react-router-dom`)
- **Backend**: Java 17 + Spring Boot 3.5.9 + Spring Security (HS256 JWT + BCrypt)
- **Database**: MongoDB (`mongodb://localhost:27017/quickmart`)

---

## Features

- **Storefront**: Hero banner, category strip, flash deals row, live search bar with instant dropdown suggestions, multi-facet filters (category, price range, rating, stock), sorting.
- **Product Details**: Full specifications, highlights, live stock indicator, customer reviews list, and interactive **Write a Review** form that recalculates average product ratings.
- **Shopping Cart**: Slide-over cart drawer with free delivery progress bar (free over ₹499), quantity steppers, and automatic **guest-to-server cart sync** upon login.
- **Checkout & Orders**: Delivery address pre-fill, promo code validation (`WELCOME15`, `SAVE10`, `QUICK50`), payment options (`UPI`, `CARD`, `COD`), order confirmation screen, order history with visual 4-step tracker, reorder, and cancellation (automatically restores stock).
- **Wishlist & Profile**: Save favorite products and manage default shipping address.
- **Admin Dashboard**: Revenue & order KPI cards, revenue-by-category chart, order status management, low-stock alerts, and full product CRUD.
- **Auto-Seeding**: On first startup against an empty database, `DataSeeder` populates **24 products** across 6 categories, sample reviews, sample orders, and demo user accounts.

---

## Demo Accounts

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Customer | `user@quickmart.com`   | `User@123`  |
| Admin    | `admin@quickmart.com`  | `Admin@123` |

---

## Promo Codes

- `WELCOME15` — 15% off (up to ₹300)
- `SAVE10` — 10% off on orders ₹300+ (up to ₹250)
- `QUICK50` — Flat ₹50 off on orders ₹250+

---

## Project Structure

```
quickmart/
├── backend/    # Java 17 + Spring Boot 3.5.9 + Spring Data MongoDB (port 8080)
└── frontend/   # React + Vite + JavaScript (port 5173, proxies /api -> :8080)
```

---

## How to Run Locally

### 1. Start MongoDB
Ensure MongoDB is running on `mongodb://localhost:27017`. On macOS with Homebrew:
```bash
brew services start mongodb-community@7.0
```
*(Or run `mongod --dbpath ~/data/db` manually.)*

### 2. Start the Java Backend
```bash
cd backend
# Ensure Java 17+ is active, e.g. on macOS:
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
mvn spring-boot:run
```
API runs at `http://localhost:8080` (health check: `GET http://localhost:8080/api/health`).

### 3. Start the React Vite Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
