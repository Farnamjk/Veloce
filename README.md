# VELOCE — Real Full-Stack Store (v3 "Cinematic Edition")

VELOCE is a fictional international premium automotive parts brand, rebuilt as a
**real store**: a React (Vite + TypeScript) frontend, an ASP.NET Core 8 API, and
a database — server-side cart and orders, JWT auth, a brake-kit configurator,
a full-kit builder with a 5% bundle discount, sandbox checkout, order tracking,
wishlist, saved configurations, and an admin area.

**v3 "Cinematic Edition" (2026-12-06):** a full redesign of the v2 store.
Light-first warm-paper design (deep racing-green dark chapters, molten-orange
accent, brass) instead of the all-black v2 look; a chapter-based cinematic
home journey (Braking / Power / Air / Grip / Control) with scroll-scrubbed
3D; a new Workshop / Backstage route with a hidden easter egg; 12 products
(up from 6) with richly detailed procedural 3D models; per-route signature
entrances and custom animated controls; Lenis + GSAP scroll choreography.
The cart drawer now renders via a portal above everything (v2 drawer bug
fixed), and guest checkout correctly sends the guest token. Same API
contract, same demo logins, same prices for the original 6 products.

Same brand, same products, same copy as the original static demo — but
everything is real and persisted. Currency is USD; prices are integer dollars.

## Architecture

```
veloce-store-v3/
├── src/
│   ├── veloce-web/            # React frontend (Vite + TS) — http://localhost:5173
│   ├── Veloce.Api/            # ASP.NET Core 8 API — http://localhost:5000
│   ├── Veloce.Application/    # DTOs, services, interfaces (clean architecture)
│   ├── Veloce.Domain/         # Entities, enums
│   └── Veloce.Infrastructure/ # EF Core DbContext, seed data, JWT, BCrypt
├── tests/Veloce.Tests/        # xUnit integration tests (WebApplicationFactory)
├── SPEC.md                    # Single source of truth (catalog, API contract)
└── docker-compose.yml         # API + SQL Server 2022 (optional)
```

Conventions (same as the BankCore reference build):

- **Database:** SQLite by default (`veloce.db` next to the exe). Set
  `Database:Provider=SqlServer` plus the SqlServer connection string to use
  SQL Server instead — env-var switch only, no file edits. The database is
  created with `EnsureCreated()` at startup; **no EF migrations**.
- **Auth:** JWT — 15-minute access token + rotating 7-day refresh token
  (SHA-256 hashed at rest). Roles: `Admin` / `Customer`. BCrypt passwords.
- **API versioning:** `/api/v1/...` is canonical; plain `/api/...` also works
  (default v1). Enums travel as strings in JSON. Errors are RFC 7807
  `ProblemDetails`. Pagination shape: `{ items, total, page, pageSize }`.
- **Rate limiting:** 5/min on auth endpoints, 100/min globally, preflight
  OPTIONS exempt.
- **Logging:** Serilog to console + rolling daily files (`logs/`, 14 days).
- **Swagger:** `/swagger`. Swashbuckle 6.9.0's bundled UI rejects openapi
  3.0.4, so a middleware rewrites the served `swagger.json` version to 3.0.1
  (document unchanged).

## Catalog (seeded)

12 products, 6 categories (Braking, Chassis, Powertrain, Aero, Cockpit,
Lighting), 4 fitment vehicles, and the CCB—X brake-kit configurator (finish,
rotor, pads, lines, service — base $8,490). The full-kit builder covers
`ccb-x`, `vf-1`, `ti-race`, `aero-gt`, `cs-1` with a 5% bundle discount when
all five are in the kit; the six newer products (`coil-x`, `sw-1`, `ic-1`,
`im-1`, `lsd-1`, `led-1`) are catalog-only and are not part of the kit.
Order tracking steps: Order placed → In production → Quality check →
Shipped → Delivered.

## Run it (Windows)

Prerequisites: .NET 8 SDK, Node 24 + npm.

```powershell
# API (from the repo root)
dotnet run --project src/Veloce.Api
# → http://localhost:5000, Swagger at http://localhost:5000/swagger

# Web (from a second terminal)
cd src/veloce-web
npm install
npm run dev
# → http://localhost:5173
```

The API seeds demo data on first run. To switch to SQL Server, run SQL Server
locally (or `docker compose up sqlserver`) and start the API with:

```powershell
$env:Database__Provider = "SqlServer"
$env:ConnectionStrings__SqlServer = "Server=localhost,1433;Database=veloce;User Id=sa;Password=<your-password>"
dotnet run --project src/Veloce.Api
```

Docker (API + SQL Server 2022) — **not verified on this Linux VM**
(Docker cannot run containers here):

```powershell
docker compose up --build
```

## Public demo deployment

The defaults in `appsettings.json` are **local-dev only** and are public in
this repo: the JWT signing key is a known dev default and the seeded demo
passwords are `Admin123!` / `User123!`. A public deploy MUST override them
with strong random values via environment variables **before the first
start** — the API refuses to start in `Production` with the dev-default JWT
key still in place.

```powershell
# Generate a strong random JWT key (at least 32 characters; 48+ recommended)
# PowerShell:
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
# Linux/macOS:
openssl rand -base64 48

$env:ASPNETCORE_ENVIRONMENT = "Production"
$env:Jwt__Key = "<the generated key>"
$env:Seed__AdminPassword = "<strong random admin password>"
$env:Seed__CustomerPassword = "<strong random customer password>"
# plus your frontend origin (replaces the first CORS entry; the localhost
# entries from appsettings.json stay unless you also override __1..__3 —
# harmless for a demo, since CORS only constrains browsers):
$env:Cors__AllowedOrigins__0 = "https://your-frontend-host"
dotnet run --project src/Veloce.Api
```

Notes:

- `Jwt__Key` overrides `Jwt:Key` for both signing and validation (both read
  it through ASP.NET Core configuration). Never commit the real key.
- `Seed__AdminPassword` / `Seed__CustomerPassword` override the seeded demo
  passwords — but only when the users are **first created**. A database that
  already exists keeps the password it was seeded with, so set these before
  the very first start (or delete `veloce.db` / start with a fresh database).
- The seeded demo logins stay overridable, not removed: with no env vars set,
  local dev works exactly as before (`Admin123!` / `User123!`).
- The checkout is a sandbox (no real money); card numbers are never sent,
  logged, or stored — only the last 4 digits.

## Demo logins

| Account | Email | Password | Role |
|---|---|---|---|
| Admin | `admin@veloce.local` | `Admin123!` | Admin |
| Customer | `user@veloce.local` | `User123!` | Customer |

The demo customer starts with two orders — one **Delivered**
(`VLC-<year>-0001`, $12,270) and one **In production** (`VLC-<year>-0002`,
$4,290) — so order history and tracking are visible immediately.

## API summary

Base: `http://localhost:5000` (also `/api/v1/...`). JSON, camelCase.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` (201) · `login` · `refresh` (rotating) · `logout` (204) · `GET /api/auth/me` |
| Catalog | `GET /api/products` (search, category, price range, finish, sort, pagination) · `GET /api/products/{slug}` · `GET /api/categories` · `GET /api/vehicles` |
| Configurator | `GET /api/configurator/brake-kit` · `POST /api/configurator/brake-kit/price` · `POST /api/configurator/kit/price` (5% bundle discount) · `POST /api/configurator/brake-kit/add-to-cart` |
| Cart | `GET /api/cart` · `POST /api/cart/items` (201, stock-validated) · `PUT /api/cart/items/{id}` · `DELETE /api/cart/items/{id}` · `DELETE /api/cart` · `POST /api/cart/merge` (guest → user, on login) |
| Orders | `POST /api/orders/checkout` (201, sandbox payment) · `GET /api/orders` · `GET /api/orders/{id}` (timeline) · `GET /api/orders/track/{number}?email=` (public) |
| Wishlist | `GET /api/wishlist` · `POST /api/wishlist` (201, idempotent) · `DELETE /api/wishlist/{slug}` (204) |
| Configurations | `GET /api/configurations` · `POST /api/configurations` (201) · `DELETE /api/configurations/{id}` (204) |
| Admin | `GET/POST/PUT/DELETE /api/admin/products` · `POST/PUT/DELETE /api/admin/categories` · `GET /api/admin/orders` (+ status filter) · `PUT /api/admin/orders/{id}/status` · `GET /api/admin/stats` |
| Health | `GET /health` (liveness) · `GET /health/ready` (incl. DB check) |

**Cart identity:** signed-in user (JWT) or guest via the `X-Guest-Token` header
(a client-generated GUID). On login the frontend calls `POST /api/cart/merge`
to move the guest cart into the user cart.

**Checkout / payment sandbox:** no real money. Send `payment: { method:
"sandbox-card", cardLast4, cardholderName, cardToken }`. Every card is
approved **except** one ending `0002` (`cardToken: "tok_visa_0002"`), which is
declined with **402 `PaymentDeclined`**. Full card numbers are never sent,
logged, or stored — only the last 4 digits. Stock is validated and decremented
atomically; the cart is cleared on success. Order numbers are sequential:
`VLC-2026-0001`, `VLC-2026-0002`, …

**Admin rules:** deleting a product that existing orders reference returns
409 (soft-delete otherwise); deleting a category that has products returns
409. Order status accepts any valid step of the flow (enum name or display
label, e.g. `"Shipped"` or `"Quality check"`). Low stock in stats = stock < 10.

## Tests

```powershell
dotnet test
```

Integration tests run against a throwaway SQLite file via
`WebApplicationFactory` (environment `Testing`, which disables rate limiting
so the suite is not throttled). Coverage: auth (register/login/refresh
rotation/logout/me), catalog filters + pagination, configurator price math
(incl. −$700 rotor and the 5% kit discount), cart + stock validation, guest
merge, checkout happy path + decline card `0002`, guest checkout, order
timeline + public tracking, wishlist, saved configurations, admin CRUD +
409s + 403 for non-admins.

## Screenshots

Screenshots of the storefront are in the frontend workspace; the API has no
UI beyond Swagger (`/swagger`).
