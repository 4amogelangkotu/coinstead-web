# Coinstead Web

The web app for Coinstead, a household money app: accounts and transfers, transactions, budgets, savings goals, recurring bills, shopping lists, reports, and bank statement import. It runs on top of [coinstead-api](https://github.com/4amogelangkotu/coinstead-api), which holds the data and the business rules.

Live at **https://coinstead-web.vercel.app**. For the full project write-up (why it was built, how the import, scheduling and security work, and more screenshots), see [Coinstead on my portfolio](https://agkotu-portfolio-2w4s.vercel.app/project/coinstead).

![Coinstead dashboard: net worth, income and spending this month, budget progress and recent transactions](docs/dashboard.webp)

## Features

| Page | What it does |
| --- | --- |
| Dashboard | Net worth (assets less what you owe), income and spending for the current financial month, budget progress and recent transactions |
| Accounts | Cheque, savings, credit card, credit account, cash and investment accounts; credit limits, minimum payments and due days for the ones you owe on |
| Transactions | Search, filters (account, category, type, date range), sortable columns, pagination, category changes straight from the list, and transfers between accounts |
| Import | Upload a PDF or CSV bank statement, review every row (category, duplicate flag) and confirm before anything is saved |
| Categories | Income and expense categories, plus keyword rules that categorise imports, with "Generate from history" to propose rules from past transactions |
| Budgets | Budgets across one or more categories, with daily, weekly, monthly, yearly or custom periods; totals across all budgets |
| Savings goals | Goals linked to a savings account, with part of its balance allocated to each and the monthly amount needed to hit a target date |
| Recurring | Repeating income, expenses and transfers that the API runs every hour, plus "Run due now" |
| Shopping lists | Lists with estimated prices and tick-off items, laid out for a phone in a shop |
| Reports | Spend by category, income against expenses per month, and budget against actual, filtered by account and date range |
| Calculator | Simple, loan repayment, savings goal and 50/30/20 budget calculators |
| Profile and Settings | Name and password, "Log out everywhere", light/dark/system theme, currency, the day your financial month starts (such as payday), and a JSON export of all your data |

### On a phone

Below 768px the sidebar becomes a slide-out sheet and a bottom tab bar takes over, with a centre button that opens New transaction from any page. Wide tables become lists whose rows open details in a bottom sheet, dialogs open as bottom sheets, and tap targets are 40-44px. The app can be installed to the home screen (`src/app/manifest.ts`).

![Coinstead on a phone: dashboard, transactions and a shopping list](docs/mobile.webp)

### Usability details

- Deletes can be undone: the item disappears at once and the delete is only sent when the Undo toast closes (`src/lib/undo-delete.ts`). Deleting an account asks first.
- Form errors appear under the field they belong to and are linked to it with `aria-describedby` (`src/lib/form-errors.ts`).
- Colours in the light theme meet contrast minimums.
- Amounts are formatted in the user's own currency (ZAR by default).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui on Base UI primitives, Lucide icons, Sonner toasts, next-themes
- Charts drawn by hand in `src/components/charts` (no chart library)
- A plain `fetch` API client that attaches the Bearer token to each request

## Getting started

```bash
npm install
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at your running API
npm run dev
```

Requires [coinstead-api](https://github.com/4amogelangkotu/coinstead-api) running and reachable at `NEXT_PUBLIC_API_URL` (default `http://localhost:3000/api/v1`). The API listens on port 3000, so `next dev` usually starts on 3001; the API allows browser calls from any `localhost` port.

`npm run lint` runs ESLint.

`next dev` writes `CLAUDE.md` and `AGENTS.md` (instructions for coding agents) into the project root. They are gitignored.

## Statement import

`/import` takes a PDF or CSV statement (up to 4MB) for one account and a parsing method: **Automatic** (AI if the API has `ANTHROPIC_API_KEY` configured, otherwise local), **AI-assisted (Claude)** (only offered when `GET /statement-imports/capabilities` says it is available), or **Local only** (nothing leaves the server). The browser's time zone goes with the upload, so duplicates are matched by your own calendar day.

Nothing is saved on upload. You get a review table with the date, description, amount, type, suggested category (your keyword rules first), a duplicate flag and the method that actually ran. Possible duplicates start unticked; adjust categories, untick rows, then confirm.

![Statement import review: a parsed CSV with suggested categories and a possible duplicate left unticked](docs/import.webp)

## Auth

The JWT is kept in memory and mirrored to `sessionStorage` (cleared when the tab closes) rather than `localStorage`, to limit the window an XSS payload could exfiltrate it. See `src/context/auth-context.tsx`.

A 401 on a signed-in request means the session has ended (it expired, the password changed, or "Log out everywhere" ran on another device), so the app signs out and returns to the login page (`setSessionEndedHandler` in `src/lib/api-client.ts`).

## Project structure

```
src/
  app/
    login/, register/        public routes
    (app)/                   signed-in routes behind (app)/layout.tsx, one folder per page:
                              dashboard, accounts, categories, transactions, import, budgets,
                              savings, shopping (+ [id]), calculator, recurring, reports,
                              profile, settings
    manifest.ts              install-to-home-screen manifest
  components/
    app-sidebar.tsx          sidebar on desktop, slide-out sheet on phones
    mobile-tab-bar.tsx       bottom tab bar on phones
    mobile-list.tsx          phone lists that stand in for wide tables
    calculators/, charts/    calculator modes and hand-drawn charts
    ui/                      shadcn/ui components
  context/auth-context.tsx   login/register/logout + token storage
  hooks/                     currency formatting, pagination, sorting, viewport
  lib/
    api-client.ts            fetch wrapper, attaches the Authorization header
    types.ts                 API response types
    form-errors.ts           field-level validation messages
    undo-delete.ts           delete with an Undo toast
    quick-add.ts             opens New transaction from the tab bar
    format.ts                currency/date formatting
docs/                        screenshots for this README (demo data)
```

## Notes

- `Select` components map entity ids to display labels via `SelectValue`'s render-function prop (`{(value) => label}`); the underlying Base UI select shows raw values otherwise.
- Initial page loads use `Promise.all` and surface failures as toasts rather than failing silently.
- `api.postForm()` sends a raw `FormData` body (no `Content-Type` override) so the browser sets the multipart boundary; it is used for statement uploads.
- The sidebar sheet closes itself on route change (`setOpenMobile(false)` when the pathname changes), because the layout persists across client-side navigation within the `(app)` route group.

## Deployment

Deployed on Vercel as a standard zero-config Next.js app. `NEXT_PUBLIC_API_URL` is set as a production environment variable to `https://coinstead-api.vercel.app/api/v1`.

The GitHub repo is connected to the Vercel project, so pushes to `main` deploy to production and other branches get preview deployments.
