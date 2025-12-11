# BabbaFly - Complete Project (Node.js + Express + MongoDB + Simple Frontend)

## What's included
- `backend/` - Express backend with JWT auth, MongoDB models, routes for users, listings, categories, orders.
- `frontend/` - Simple static frontend (HTML/JS/CSS) that integrates with the backend API.

## Quick start (local)
1. Make sure you have Node.js and MongoDB installed and running.
2. Copy `.env.example` to `.env` inside the `backend` folder and set values (MONGO_URI, JWT_SECRET).
   ```bash
   cd backend
   cp .env.example .env
   # edit .env to set MONGO_URI and JWT_SECRET
   ```
3. Install backend dependencies and start server:
   ```bash
   npm install
   npm run dev
   ```
   Server will run on `http://localhost:5000` by default.
4. Serve frontend folder (open `frontend/index.html` directly or use a simple static server):
   - Using VSCode Live Server or:
   ```bash
   npx http-server ./frontend -p 8080
   ```
   Open `http://localhost:8080` and the frontend will call the backend at `http://localhost:5000/api`.

## Notes & Next steps
- Image uploads are simplified — frontend sends image URLs. Integrate Cloudinary/S3 for real uploads.
- Add production best-practices: helmet, rate-limit, CORS origin restriction, HTTPS.
- Add tests and CI, and integrate payment gateway for orders.

## Seed data (optional)
You can create categories and test users via API (or I'll provide a seed script if you want).

Enjoy! — Amit






User API Testing (Prompt Part 1)
1) Register User

POST

http://localhost:5000/api/auth/register


Body (JSON):

{
  "name":"Amit",
  "email":"amit@example.com",
  "password":"123456",
  "phone":"9999999999"
}


Expected result:
✔️ User created
✔️ JWT token return hota hai
✔️ User object return hota hai

2) Login User

POST

http://localhost:5000/api/auth/login


Response:
✔️ Token
✔️ User object
✔️ Status 200

3) Get User Profile

GET

http://localhost:5000/api/users/{userid}


Headers:

Authorization: Bearer <token>


Expected:
✔️ Correct user data
✔️ Password not included

4) Update Profile

PUT

http://localhost:5000/api/users/{userid}


Body:

{ "name": "Amit Updated" }


Expected:
✔️ Updated user returned

🔥 Listings API Testing (Prompt Part 2)

ALL LISTING ROUTES → Protected except GET

1) Create Listing

POST

http://localhost:5000/api/listings


Headers:

Authorization: Bearer <token>


Body:

{
  "title":"Bike for sale",
  "price":7000,
  "location":"Delhi",
  "images":["https://picsum.photos/200"],
  "description":"Very good condition"
}


Expected:
✔️ Listing created
✔️ Seller automatically = logged-in user

2) Get All Listings

GET

http://localhost:5000/api/listings


Expected:
✔️ Array of listings
✔️ Pagination data (total, page, limit)

3) Get Single Listing

GET

http://localhost:5000/api/listings/<id>


Expected:
✔️ Listing details
✔️ Seller populated

4) Edit Listing

PUT

http://localhost:5000/api/listings/<id>


Expected:
✔️ Only seller can edit
✔️ Admin can edit
✔️ Updated listing

5) Delete Listing

DELETE

http://localhost:5000/api/listings/<id>


Expected:
✔️ Delete allowed only for seller or admin

🔥 Filtering & Sorting Testing
✔️ Price filter
GET /api/listings?price=100-500


Expected:
✔️ 100 ≤ price ≤ 500 listings only

✔️ Location filter
GET /api/listings?location=delhi


Expected:
✔️ Only Delhi listings

✔️ Keyword search
GET /api/listings?q=bike


Expected:
✔️ Title/description me search hoga

✔️ Sorting
GET /api/listings?sort=latest
GET /api/listings?sort=price_low
GET /api/listings?sort=price_high
GET /api/listings?sort=popular


Expected:
✔️ Sorted results

🔥 Categories API Testing (Prompt Part 3)
1) Get All Categories
GET /api/categories

2) Listings Under Category
GET /api/categories/<id>/listings


Expected:
✔️ Only category-specific listings

🔥 Orders API Testing (Prompt Part 4)
1) Place Order

POST

POST /api/orders

Body:

{
  "listingId":"<id>",
  "amount":7000
}


Expected:
✔️ Order created
✔️ status → pending
✔️ paymentStatus → unpaid

2) Get Orders of User

GET

/api/orders/user/<userid>


Expected:
✔️ User’s orders only

3) Get Single Order

GET

/api/orders/<orderid>


Expected:
✔️ Full order details

🔥 Frontend Testing (Prompt Part 5)

Frontend run command:

cd frontend
npx http-server -p 8080


Open:

http://localhost:8080


Now check:
