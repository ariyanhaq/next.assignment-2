# EventHive API

Event & Ticket Booking Platform backend built with TypeScript, Express 5, and PostgreSQL (`pg`).

## Links

- **Live Deployment:** https://assignment-2-jade-alpha.vercel.app
- **GitHub Repository:** https://github.com/ariyanhaq/next.assignment-2
- **Technical Interview Video:** https://youtu.be/UFnOWnLYeJc

## Tech Stack

- Node.js & TypeScript (strict mode)
- Express 5
- PostgreSQL with native `pg` (`Pool`, raw parameterized SQL)
- `bcryptjs` for password hashing
- `jsonwebtoken` for JWT authentication

## Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/ariyanhaq/next.assignment-2.git
   cd next.assignment-2
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```env
   NODE_ENV=development
   PORT=4000
   DATABASE_URL=postgresql://username:password@host/dbname?sslmode=require
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=7d
   ```

3. **Run the server:**
   - Development:
     ```bash
     npm run dev
     ```
   - Production build & start:
     ```bash
     npm run build
     npm start
     ```

Database tables (`users`, `events`, `bookings`) are automatically initialized on server startup.

## Authentication Header

Protected endpoints require a JWT in the `Authorization` header (both formats are supported):
- `Authorization: Bearer <JWT_TOKEN>`
- `Authorization: <JWT_TOKEN>`

## API Endpoints

### Health Check
- `GET /` — Verify the server is running (`200 OK`)

### Auth (`/api/v1/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register a new user (`attendee` or `organizer`, defaults to `attendee`). Returns `201`. |
| `POST` | `/api/v1/auth/login` | Public | Log in with `email` and `password` to receive a JWT token. Returns `200`. |

**Signup Body:**
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Login Body:**
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

### Events (`/api/v1/events`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/events` | Organizer | Create a new event (`available_seats` starts equal to `total_seats`). Returns `201`. |
| `GET` | `/api/v1/events` | Public | List all events (newest first). Supports optional `?search=` query on title/description. Returns `200`. |
| `GET` | `/api/v1/events/:id` | Public | Get single event details including organizer (`id`, `name`, `email`). Returns `200`. |
| `PATCH` | `/api/v1/events/:id` | Organizer (Owner) | Partially update own event; recalculates `available_seats` if `total_seats` changes. Returns `200`. |
| `DELETE` | `/api/v1/events/:id` | Organizer (Owner) | Delete own event (blocked if confirmed bookings exist). Returns `200`. |

**Create Event Body:**
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

### Bookings (`/api/v1/bookings`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets for another organizer's upcoming event. Returns `201`. |
| `GET` | `/api/v1/bookings` | Authenticated | Get the logged-in user's bookings (newest first) with nested `event` details. Returns `200`. |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated (Owner) | Cancel an upcoming booking and restore seats to the event. Returns `200`. |

**Create Booking Body:**
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

## Response Format

- **Success:**
  ```json
  {
    "success": true,
    "message": "Operation description",
    "data": {}
  }
  ```
- **Error:**
  ```json
  {
    "success": false,
    "message": "Error description"
  }
  ```
