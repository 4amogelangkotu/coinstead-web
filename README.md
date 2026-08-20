# Personal Budgeting Web

Web frontend for the [personal-budgeting-api](https://github.com/4amogelangkotu/personal-budgeting-api): accounts, categories, transactions, budgets, recurring transactions, and spend/monthly reports, behind JWT-authenticated login and registration.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui (Base UI primitives)
- Plain `fetch` API client with a Bearer token attached per request

## Getting started

```bash
npm install
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at your running API
npm run dev
```

Requires the [personal-budgeting-api](https://github.com/4amogelangkotu/personal-budgeting-api) running and reachable at `NEXT_PUBLIC_API_URL` (default `http://localhost:3000/api/v1`).

## Auth

The JWT is kept in memory and mirrored to `sessionStorage` (cleared when the tab closes) rather than `localStorage`, to limit the window an XSS payload could exfiltrate it. See `src/context/auth-context.tsx`.

## Project structure

```
src/
  app/
    login/, register/        public routes
    (app)/                   authenticated routes behind src/app/(app)/layout.tsx,
                              one folder per resource (accounts, categories,
                              transactions, budgets, recurring, reports, dashboard)
  components/
    nav.tsx                  top nav + logout
    ui/                      shadcn/ui components
  context/auth-context.tsx   login/register/logout + token storage
  lib/
    api-client.ts            fetch wrapper, attaches Authorization header
    types.ts                 API response types
    format.ts                currency/date formatting
```

## Notes

- `Select` components map entity ids to display labels via `SelectValue`'s render-function prop (`{(value) => label}`) — the underlying Base UI select shows raw values otherwise.
- Initial page loads use `Promise.all` and surface failures as toasts rather than failing silently.
