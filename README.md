# Kudamas Back Office API

NestJS backend for the custom back office shown in the pitch deck.

## Stack

- NestJS
- PostgreSQL
- Prisma
- AWS S3 presigned upload URLs
- JWT bearer auth
- `class-validator` request validation

## Setup

```bash
pnpm install
cp .env.example .env
pnpm prisma:generate
pnpm prisma:migrate --name init
pnpm seed
pnpm dev
```

The API runs on `http://localhost:3001` by default.

## Endpoints

- `GET /products`
- `GET /products/:id`
- `POST /products`
- `PUT /products/:id`
- `DELETE /products/:id`
- `POST /products/:id/image-upload-url`
- `PUT /products/:id/image-key`
- `POST /auth/login`
- `POST /auth/refresh`

Protected product mutation routes require `Authorization: Bearer <accessToken>`.

## Environment

See `.env.example` for the required database, JWT, AWS S3, server, and seed user variables.
