# Smart Library

A responsive digital library built with React, Tailwind CSS, Express, and MongoDB. Students can discover books, submit borrowing requests, track approved loans, and open digital reading links. Administrators manage the catalogue, review requests, and view library activity.

## Project structure

```text
smart-library/
├── client/                 # React + Vite + Tailwind frontend
│   └── src/
├── api/                    # Vercel serverless API entry point
├── server/                 # Express API + MongoDB models and routes
│   ├── src/
│   └── scripts/
├── package.json            # Single root package for the frontend and API
├── vercel.json             # Vercel build, API, and SPA routing
└── README.md
```

## Requirements

- Node.js 22 or newer and npm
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
- Digital books and study resources can use a hosted reader URL or an uploaded PDF. Admins can attach PDFs up to 4 MB from the catalogue form; uploads are checked as PDFs and stored in Vercel Blob, while book and file metadata are stored in MongoDB. The app opens digital resources in a new tab. Uploaded PDFs are public, so only upload material you are allowed to share publicly.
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

The Vite development server proxies `/api` to the local Express server. Production requests use the same-origin Vercel API function, so `VITE_API_URL` normally does not need to be set. Set `CLIENT_ORIGIN` only if you host the API and frontend on separate origins.

## Deploy on Vercel

The repository includes Vercel configuration for a single deployment: Vite serves the frontend, and the Express API runs as a Vercel Function. The API function reuses a MongoDB connection between warm invocations.

1. Create a MongoDB Atlas cluster and database. Add a database user and copy the connection URI. In Atlas, allow connections from Vercel. For a student project on the free tier, this commonly means allowing `0.0.0.0/0`; use stronger network restrictions if your hosting plan supports static egress IPs.
2. In Vercel, choose **Add New → Project**, import `itsharshithere111-ux/Digital-Library-Access-and-Reading-Promotion-Platform`, and keep the repository root (`./`) as the project root. Deploy it as one project; do not import the `client` or `server` folders as separate projects. The root `package.json` and checked-in `vercel.json` configure the Vite build (`npm run build`, output `client/dist`) and API function.
3. Before deploying, add these environment variables to the Vercel project for Production and Preview:
   - `MONGODB_URI` — your Atlas connection URI, with the database name set to `smart-library`.
   - `JWT_SECRET` — a long, unique random value. Do not reuse the example value.
4. In the Vercel project’s **Storage** tab, create a **public Vercel Blob** store and connect it to this project. The Blob SDK uses Vercel’s project connection at runtime. To enable local PDF uploads too, create a Blob read-write token and set `BLOB_READ_WRITE_TOKEN` in `server/.env`; never commit that token.
5. In your local clone, copy `server/.env.example` to `server/.env`, set the same Atlas URI and a strong `JWT_SECRET`, then run:

   ```bash
   npm install
   npm run seed:books
   npm run seed:admin
   ```

   Set `ADMIN_NAME`, `ADMIN_EMAIL`, and an `ADMIN_PASSWORD` of at least 12 characters in `server/.env` before seeding the administrator. The seed commands populate Atlas; no public admin-registration route is provided.
6. Deploy from Vercel, or push a commit to `main` after connecting the GitHub repository. Vercel will build and deploy it. Check `/api/health` on your deployed domain; it should return `{"status":"ok"}`.

Do not set `VITE_API_URL` to `localhost` in Vercel. The frontend and API are deployed on the same origin. PDF uploads are limited to 4 MB to fit the serverless request path and are stored durably in Blob rather than the temporary function filesystem.
