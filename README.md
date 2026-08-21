# Personal Budgeting Web

Web frontend for the [personal-budgeting-api](https://github.com/4amogelangkotu/personal-budgeting-api): accounts, categories, transactions, budgets, recurring transactions, spend/monthly reports, and PDF statement import, behind JWT-authenticated login and registration.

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
                              transactions, budgets, recurring, reports, import, dashboard)
  components/
    app-sidebar.tsx          nav sidebar (desktop) / slide-out drawer (mobile, <768px) + logout
    ui/                      shadcn/ui components, including the sidebar/sheet/tooltip primitives
  context/auth-context.tsx   login/register/logout + token storage
  lib/
    api-client.ts            fetch wrapper, attaches Authorization header
    types.ts                 API response types
    format.ts                currency/date formatting
```

## Statement import

`/import` lets you upload a bank/financial statement PDF and choose a parsing method: **Automatic** (AI if the API has `ANTHROPIC_API_KEY` configured, otherwise local), **AI-assisted (Claude)** (only offered when the API reports it's available, via `GET /statement-imports/capabilities`), or **Local only** (regex-based, nothing leaves the server). Nothing is saved on upload — you get a review table (date, description, amount, type, suggested category, duplicate flag, and which method actually ran) where you can adjust categories and uncheck rows before confirming the import.

## Notes

- `Select` components map entity ids to display labels via `SelectValue`'s render-function prop (`{(value) => label}`) — the underlying Base UI select shows raw values otherwise.
- Initial page loads use `Promise.all` and surface failures as toasts rather than failing silently.
- `api.postForm()` sends a raw `FormData` body (no `Content-Type` override) so the browser sets the multipart boundary — used for the PDF upload.

## Navigation

`src/components/app-sidebar.tsx` (shadcn's `Sidebar` primitive) renders as a persistent left sidebar on desktop and collapses into a `Sheet` slide-out drawer on screens under 768px, opened via the hamburger `SidebarTrigger` in the header. The drawer auto-closes on route change (`setOpenMobile(false)` on pathname change) since the layout persists across client-side navigation within the `(app)` route group.

## Deployment

Live at `https://personal-budgeting-web.vercel.app`, deployed via `vercel --prod` (standard zero-config Next.js deploy). `NEXT_PUBLIC_API_URL` is set as a production env var to `https://personal-budgeting-api.vercel.app/api/v1`.

The GitHub repo is connected to the Vercel project, so pushes to `main` auto-deploy to production.
