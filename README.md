# NNPTUDM Project

This is a Node.js application for user and role management with reservations.

## Installation

1. Install dependencies:
   npm install

2. Set up MongoDB and update .env file.

3. Seed the database:
   npm run seed

4. Run the server:
   npm start

## Sample Data

- Admin user: username: admin, password: admin123
- Roles: admin, mod
- Products: Book 1 ($10), Book 2 ($15)

## API Endpoints

### Users

- POST /api/users/login
- GET /api/users (admin)
- GET /api/users/:id (admin, mod)
- POST /api/users (admin)
- PATCH /api/users/:id (admin)
- DELETE /api/users/:id (admin)
- POST /api/users/enable (admin)
- POST /api/users/disable (admin)
- POST /api/users/change-password

### Roles

- GET /api/roles (admin, mod)
- GET /api/roles/:id (admin, mod)
- POST /api/roles (admin)
- PATCH /api/roles/:id (admin)
- DELETE /api/roles/:id (admin)

### Products

- GET /api/products
- GET /api/products/:id
- POST /api/products (admin, mod)
- PATCH /api/products/:id (admin, mod)
- DELETE /api/products/:id (admin)

### Reservations

- GET /api/reservations
- GET /api/reservations/:id
- POST /api/reservations/reserveACart
- POST /api/reservations/reserveItems
- POST /api/reservations/cancelReserve/:id
