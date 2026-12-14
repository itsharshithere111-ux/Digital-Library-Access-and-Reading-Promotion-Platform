# Smart Library

A responsive digital library built with React, Tailwind CSS, Express, and MongoDB. Students can discover books, submit borrowing requests, track approved loans, and open digital reading links. Administrators manage the catalogue, review requests, and view library activity.

## Project structure

```text
smart-library/
├── client/                 # React + Vite + Tailwind frontend
│   └── src/
├── server/                 # Express API + MongoDB models and routes
│   ├── src/
│   └── scripts/
├── package.json            # Workspace scripts and shared install
└── README.md
```

## Requirements

- Node.js 20.19 or newer (or Node.js 22+) and npm
- MongoDB running locally, or a MongoDB Atlas connection string

## Install and configure

1. In this folder, install all workspace dependencies:

   ```bash
   npm install
   ```

2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random secret.

3. Add starter books to the catalogue:

   ```bash
   npm run seed:books
   ```

4. Create an administrator account. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`, then run:

   ```bash
   npm run seed:admin
   ```

   Admins sign in from the regular login form using the seeded email and password. New public registrations always create student accounts.

5. Start the API and frontend together:

   ```bash
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The API listens on `http://localhost:5000`.

## How it works

- Visitors can browse, search, filter, and sort the public catalogue without an account.
- Students register or sign in, submit borrowing requests, and return approved loans from their dashboard. A request is not an issued book until an admin approves it.
- Admins can add, edit, and remove books; approve or reject pending requests; activate or deactivate student accounts; and review library statistics. Accounts with issued books cannot be deactivated until those books are returned.
- Digital books and study resources can use a hosted reader URL or an uploaded PDF. Admins can attach PDFs up to 20 MB from the catalogue form; uploads are checked as PDFs and stored in `server/uploads`, while book and file metadata are stored in MongoDB. The app opens digital resources in a new tab.
- Passwords are hashed with bcrypt before storage. Private API endpoints use signed bearer tokens and role checks.

## Useful commands

```bash
npm run dev          # Start frontend and backend
npm run build        # Create a production frontend build
npm run seed:books   # Add the sample catalogue
npm run seed:admin   # Create/update the administrator account
```

## API outline

All endpoints are prefixed with `/api`.

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/auth/register`, `/auth/login` | Public |
| `GET` | `/auth/me` | Signed in |
| `GET` | `/books` | Public |
| `POST` | `/loans` | Student |
| `GET` | `/loans/me` | Student |
| `PATCH` | `/loans/:id/return` | Student |
| `GET` | `/admin/stats`, `/admin/loans`, `/admin/users` | Admin |
| `POST`, `PATCH`, `DELETE` | `/admin/books` and `/admin/books/:id` | Admin |
| `PATCH` | `/admin/loans/:id/status` | Admin |

Set `CLIENT_ORIGIN` in `server/.env` if the frontend is hosted on a different origin. Set `API_PUBLIC_URL` to the public API origin when the app is behind a proxy. Set `VITE_API_URL` in the frontend environment if the API is hosted somewhere other than `http://localhost:5000/api`.
