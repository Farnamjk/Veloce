# VELOCE — Real Full-Stack Store: Build Specification

> Single source of truth for the backend and frontend builders. Read this file
> fully before writing code. Do not invent conflicting contracts: the API
> contract in §5 is binding for both sides.

## 1. What this is

VELOCE is a fictional international premium automotive parts brand. The old
site was a single static HTML demo (see
`~/workspace/your_files/veloce-premium-automotive-components/veloce-premium-automotive-components.html`).
This rebuild is a REAL store: React frontend + ASP.NET Core 8 API + database,
server-side cart/orders, JWT auth, admin. Same brand, same products, same
copy, same restrained premium look — but everything is real and persisted.

- **Build location:** `~/workspace/veloce-store-v3/`
- **Do NOT touch** the old exported HTML deliverable. **Do NOT deploy
  publicly. Do NOT push to GitHub.**
- **Ports:** API `http://localhost:5000` (Swagger at `/swagger`),
  frontend Vite dev server `http://localhost:5173`.
- **Toolchain on this VM:** .NET SDK 8 at `~/dotnet/dotnet` (NOT on PATH —
  use `~/dotnet/dotnet` or `source ~/.bashrc`). Node v24 + npm 10.
  Headless Chrome: `~/chrome/opt/google/chrome/chrome`.

## 2. Catalog (seed data — use EXACTLY these values)

Currency: USD. Prices are integers (whole dollars).

Categories (6): `braking` Braking · `chassis` Chassis · `powertrain`
Powertrain · `aero` Aero · `cockpit` Cockpit · `lighting` Lighting.

Vehicles (for fitment filter): `gt` GT Coupé · `roadster` Roadster ·
`suv` Sport SUV · `track` Track Special. All products fit all four
vehicles except where noted below (keep it simple: every product lists all
four vehicles as compatible).

### Products (12)

**1. ccb-x — CCB—X Carbon Ceramic Brake System**
- SKU `VLC—BRK—410X`, category `braking`, system `SYS.01`, unit `Axle set`
- Price **8490**, stock 12, weight 4.45 kg, material `Carbon ceramic`
- Short: `CCB—X Brake System`
- Desc: `410 mm C/SiC rotors, 6-piston monobloc calipers, pads and braided lines for one axle.`
- Overview: `The CCB—X is built around a long-fibre carbon-ceramic (C/SiC) rotor that is cast, machined and balanced as one piece, then paired with a caliper milled from a single aluminium billet. Forty consecutive stops from 300 km/h at Nardò produced no measurable fade and 0.3 mm of total pad wear.`
- Spec stat: value `1,150`, unit `°C`, label `Thermal ceiling`
- Compare-against: `Cast-iron system`
- Finishes (caliper): Rosso Veloce `#D92323` +0 · Giallo Modena `#FFC400` +0 ·
  Blu Notte `#2456C8` +150 · Nero Opaco `#232326` +0 · Argento Grezzo `#D8D9DE` +250
- 3D model type: `brake` (disc + caliper)

**2. vf-1 — VF—1 Forged Wheel**
- SKU `VLC—CHS—VF1`, category `chassis`, system `SYS.02`, unit `Per corner`
- Price **1890**, stock 24, weight 8.9 kg, material `Forged aluminium`
- Short: `VF—1 Forged Wheel`
- Desc: `One-piece forged 6061—T6 wheel with flow-formed barrel. 19, 20 and 21-inch fitments.`
- Overview: `Each VF—1 starts as a 6061—T6 billet, forged under 8,000 tonnes, then flow-formed so the barrel's grain follows the load path. The spoke faces are machined last — that is why they catch light the way they do — and every wheel is X-rayed before it is boxed.`
- Spec stat: value `−38`, unit `%`, label `Unsprung mass vs. cast`
- Compare-against: `Cast alloy wheel`
- Finishes: Nero Opaco `#232326` +0 · Argento Grezzo `#D8D9DE` +0 ·
  Bronzo Satinato `#8C6A3F` +180 · Rosso Veloce `#D92323` +220
- 3D model type: `wheel`

**3. ti-race — Ti—Race Titanium Exhaust**
- SKU `VLC—PWR—TIR`, category `powertrain`, system `SYS.04`, unit `Full system`
- Price **4290**, stock 8, weight 11.4 kg, material `Grade-5 titanium`
- Short: `Ti—Race Exhaust`
- Desc: `Full grade-5 titanium system with active valve. Hand-welded, 214 joints, no filler shortcuts.`
- Overview: `Two hundred and fourteen welds, one pair of hands, zero filler rod shortcuts. The Ti—Race is TIG-welded under argon from 1.0 mm grade-5 sheet, so the whole system weighs less than the stock muffler it replaces — and the valve gives you quiet mornings and honest noise on demand.`
- Spec stat: value `214`, unit ``, label `Hand TIG welds`
- Compare-against: `Stainless steel system`
- Finishes: Natural Titanium `#D8D9DB` +0 · Burnt Blue Tint `#3D5A99` +240 ·
  Nero Ceramic Coat `#232326` +390
- 3D model type: `exhaust`

**4. t-works — T—Works Turbocharger**
- SKU `VLC—PWR—TW2`, category `powertrain`, system `SYS.04`, unit `Unit`
- Price **5620**, stock 6, weight 13.6 kg, material `Billet aluminium / Inconel`
- Short: `T—Works Turbocharger`
- Desc: `Twin-scroll turbo with billet compressor wheel and ceramic ball bearings. Spool from 2,100 rpm.`
- Overview: `A twin-scroll turbine housing keeps exhaust pulses divided all the way to the Inconel wheel, so boost builds from 2,100 rpm instead of 3,400. The billet compressor wheel is cut to a 0.02 mm tolerance and the ceramic ball-bearing core cuts spool friction by 40%.`
- Spec stat: value `+18`, unit `%`, label `Low-end torque`
- Compare-against: `Journal-bearing turbo`
- Finishes: Polished Housing `#C9C9CE` +0 · Nero Coat `#232326` +160 ·
  Rosso Housing `#D92323` +210
- 3D model type: `turbo`

**5. aero-gt — Aero GT Rear Wing**
- SKU `VLC—AER—GT1`, category `aero`, system `SYS.03`, unit `Assembly`
- Price **3150**, stock 10, weight 3.9 kg, material `Dry carbon`
- Short: `Aero GT Wing`
- Desc: `Dry-carbon swan-neck wing, three-position adjustable. 412 kg of downforce at 250 km/h.`
- Overview: `Shaped over 214 wind-tunnel hours and refined in CFD until the wake stopped arguing. The swan-neck mounts keep the wing's working underside clean, and three indexed positions — Road, Track, Attack — change with two bolts in four minutes.`
- Spec stat: value `0.021`, unit ``, label `ΔCd drag penalty`
- Compare-against: `Wet-lay carbon wing`
- Finishes: Gloss Carbon `#2A2A2E` +0 · Matte Carbon `#17171A` +0 ·
  Rosso Accent Stripe `#D92323` +140
- 3D model type: `wing`

**6. cs-1 — CS—1 Carbon Bucket Seat**
- SKU `VLC—COK—CS1`, category `cockpit`, system `SYS.05`, unit `Per seat`
- Price **2740**, stock 14, weight 5.8 kg, material `Carbon monocoque`
- Short: `CS—1 Bucket Seat`
- Desc: `One-piece carbon shell with Alcantara contact zones and harness pass-throughs. FIA 8855.`
- Overview: `You read the road through your hips long before the steering wheel speaks. The CS—1 shell is moulded to hold you exactly where the information arrives — firm at the ribs, open at the shoulders — and it stays silent over a six-hour drive.`
- Spec stat: value `−11`, unit `kg`, label `Versus the OEM seat`
- Compare-against: `Steel-frame sport seat`
- Finishes: Nero Alcantara `#232326` +0 · Rosso Stitching `#D92323` +120 ·
  Cognac Leather Zones `#9A5B33` +480
- 3D model type: `seat`

**7. coil-x — COIL—X Coilover Suspension**
- SKU `VLC—CHS—CLX`, category `chassis`, system `SYS.02`, unit `Axle set`
- Price **3480**, stock 9, weight 18.2 kg, material `Anodised aluminium / Steel`
- Short: `COIL—X Coilover Suspension`
- Desc: `Two-way adjustable coilovers with remote reservoirs and 24 clicks of damping.`
- Overview: `Thirty millimetres of ride-height range, twenty-four clicks of damping, and a remote reservoir that keeps the oil cool when the road gets serious. The COIL—X is valved for the street first and the track second — firm when you ask, never punishing when you don't.`
- Spec stat: value `24`, unit ``, label `Damping clicks`
- Compare-against: `Fixed-rate suspension`
- Finishes: Racing Green Anodise `#0C2E26` +0 · Brass Anodise `#B08D57` +180 ·
  Nero Opaco `#232326` +0 · Molten Orange `#E4572E` +220
- 3D model type: `coilover`

**8. sw-1 — SW—1 Carbon Steering Wheel**
- SKU `VLC—COK—SW1`, category `cockpit`, system `SYS.05`, unit `Unit`
- Price **1640**, stock 16, weight 1.9 kg, material `Carbon / Alcantara`
- Short: `SW—1 Steering Wheel`
- Desc: `Carbon wheel with Alcantara grips, shift lights and a flat bottom. 350 mm.`
- Overview: `Three hundred and fifty millimetres of carbon, Alcantara where your hands actually live, and a shift-light strip you read in your peripheral vision. The flat bottom is not a styling cue — it is how you know where straight ahead is without looking down.`
- Spec stat: value `350`, unit `mm`, label `Wheel diameter`
- Compare-against: `OEM leather wheel`
- Finishes: Nero Alcantara `#232326` +0 · Rosso Stitching `#D92323` +120 ·
  Cognac Leather `#9A5B33` +380
- 3D model type: `steering-wheel`

**9. ic-1 — IC—1 Front-Mount Intercooler**
- SKU `VLC—PWR—IC1`, category `powertrain`, system `SYS.04`, unit `Unit`
- Price **1980**, stock 11, weight 7.6 kg, material `Bar-and-plate aluminium`
- Short: `IC—1 Intercooler`
- Desc: `Bar-and-plate front-mount intercooler, 620 mm core, cast end tanks.`
- Overview: `A 620 mm bar-and-plate core with cast end tanks, built to hold intake temperatures within eight degrees of ambient on a full-throttle pull. The core is pressure-tested to 4 bar before it leaves the bench — boost leaks are someone else's problem.`
- Spec stat: value `8`, unit `°C`, label `Above ambient at full boost`
- Compare-against: `Tube-and-fin intercooler`
- Finishes: Natural Aluminium `#D8D9DE` +0 · Nero Coat `#232326` +140 ·
  Brass End Tanks `#B08D57` +260
- 3D model type: `intercooler`

**10. im-1 — IM—1 Intake Manifold**
- SKU `VLC—PWR—IM1`, category `powertrain`, system `SYS.04`, unit `Unit`
- Price **2260**, stock 7, weight 6.4 kg, material `Cast aluminium`
- Short: `IM—1 Intake Manifold`
- Desc: `Cast plenum manifold with velocity stacks and equal-length runners.`
- Overview: `Equal-length runners, a cast plenum shaped by flow-bench hours, and velocity stacks inside the plenum where nobody sees them — because the air does not care about appearances, only about the path. Throttle response you feel in the first ten metres.`
- Spec stat: value `+12`, unit `%`, label `Mid-range airflow`
- Compare-against: `Stamped-steel manifold`
- Finishes: Natural Cast `#C9C9CE` +0 · Nero Ceramic `#232326` +160 ·
  Molten Orange `#E4572E` +200
- 3D model type: `manifold`

**11. lsd-1 — LSD—1 Limited-Slip Differential**
- SKU `VLC—PWR—LSD`, category `powertrain`, system `SYS.04`, unit `Unit`
- Price **2890**, stock 8, weight 14.8 kg, material `Forged steel / Carbon clutch`
- Short: `LSD—1 Differential`
- Desc: `Clutch-type limited-slip differential with carbon plates and 40% lockup.`
- Overview: `Carbon clutch plates, a 40% lockup under power, and a ramp angle tuned so the car rotates on corner entry instead of pushing wide. The LSD—1 does not shout about itself — you notice it the first time you get back on the power early and the car simply goes.`
- Spec stat: value `40`, unit `%`, label `Lockup under power`
- Compare-against: `Open differential`
- Finishes: Natural Steel `#C9C9CE` +0 · Nero Coat `#232326` +120 ·
  Brass Plates `#B08D57` +240
- 3D model type: `differential`

**12. led-1 — LED—1 Matrix Headlight**
- SKU `VLC—LGT—LED`, category `lighting`, system `SYS.06`, unit `Pair`
- Price **3190**, stock 10, weight 4.2 kg, material `Polycarbonate / Aluminium`
- Short: `LED—1 Matrix Headlight`
- Desc: `Matrix LED pair with adaptive beam, 84 segments per lamp, DRL signature.`
- Overview: `Eighty-four individually addressed LED segments per lamp, an adaptive beam that carves around oncoming traffic, and a daytime signature you recognise from a hundred metres. Sealed, vented, and tested through a thousand thermal cycles before it earns the badge.`
- Spec stat: value `84`, unit ``, label `LED segments per lamp`
- Compare-against: `Halogen headlight`
- Finishes: Clear Lens `#D8D9DE` +0 · Smoked Lens `#232326` +180 ·
  Brass Accent `#B08D57` +240
- 3D model type: `headlight`

### Configurator (CCB—X brake kit — base $8,490)

Option groups (each option: key, name, sub, priceDelta):
- `finish` Caliper finish: rosso Rosso Veloce `The signature VELOCE red` +0 ·
  giallo Giallo Modena `A nod to the home of Italian racing` +0 ·
  blu Blu Notte `Deep night blue, metallic flake` +150 ·
  nero Nero Opaco `Matte black, understatement as a statement` +0 ·
  argento Argento Grezzo `Raw machined aluminium, clear-coated` +250
- `rotor` Rotor: r410 `410 mm rotor` `Maximum thermal mass for heavy cars and long tracks` +0 ·
  r390 `390 mm rotor` `Lighter, for cars under 1,350 kg — saves $700` −700
- `pads` Pad compound: street `Street compound` `Quiet, low dust, kind to rotors` +0 ·
  endurance `Endurance compound` `Fast-road and track-day balance` +320 ·
  sprint `Sprint compound` `Maximum bite, race use — expect dust and voice` +540
- `lines` Brake lines: steel `Braided steel lines` `The proven standard, PTFE core` +0 ·
  ti `Titanium lines` `42% lighter, zero corrosion, firmer pedal` +410
- `service` Fluid & service: std `Standard fill` `DOT 4 fluid, fitting guide included` +0 ·
  race `Race fluid + bedding-in service` `600°F dry boiling point; the studio beds the pads for you` +190

### Full-kit builder

Kit products (in order): `ccb-x`, `vf-1`, `ti-race`, `aero-gt`, `cs-1`.
A kit is any subset of these with a chosen finish each. Live total = sum of
(unit price + finish delta) × qty. If all five are in the kit, apply a 5%
bundle discount on the total. "Add kit to cart" adds one cart line per kit
item (product + finish + qty).

### Order tracking steps (in order)

`Order placed` → `In production` → `Quality check` → `Shipped` → `Delivered`

### Field Notes (Stories — static content, titles)

- `248 metres from 300 km/h` · `The 8-millisecond damper` ·
  `Titanium, welded by hand` · `Fitment guide` · `Warranty — 5 years` ·
  `Contact the studio`

### Brand copy

- Hero headline: `Precision in motion.`
- Nav: `Featured` `Stories` `Store` `Configure` `Field Notes`
- Section lines: `The Collection` · `Build your complete kit` ·
  `From the test cell` · `Your car, re-engineered.` ·
  `Numbers first. Opinions later.`
- Test-cell stats (home page): `Machining tolerance` · `Damper sampling` ·
  `Cycle fatigue testing` · `Thermal soak` (present as a stat strip with
  plausible values; do not invent fake precision claims beyond these labels).

## 3. Design tokens & READABILITY (binding — user requirement)

> **v3 "Cinematic Edition" (2026-12-06) supersedes the v2 dark tokens below.**
> The user rejected the all-black look. v3 is LIGHT-FIRST: warm paper
> background, ink text, deep racing-green dark chapters (never pure black),
> one molten-orange accent, brass as a secondary metallic accent. Every
> route has its own cinematic motion identity (Lenis smooth scroll + GSAP
> ScrollTrigger + framer-motion micro-interactions); nothing is a generic
> fade. Parts are rendered as detailed procedural Three.js models (machined
> metal, carbon weave, drilled holes, bolts, engraved branding) with spec
> callouts. Cart drawer renders via a React portal at document-body level
> (z-index 300+) — never inside the sticky header. New route `/workshop`
> (Backstage) with a hidden easter egg.

Premium, professional, highly readable. Eyes must not strain; browsing must
not feel tiring or boring. Restrained palette, light-first warm paper base,
ONE molten-orange accent + brass, proper contrast, no saturated/neon colors
anywhere, consistent accent use, readable sizes/line-height, generous spacing.

```
--bg:        #F2EFE9   (warm paper)
--surface:   #FBFAF7
--surface-2: #E9E4D8
--ink:       #161513
--ink-2:     #3D3A33   (secondary text)
--muted:     #6E6A63   (tertiary text on paper — do not go dimmer)
--line:      rgba(22,21,19,.14)
--line-strong: rgba(22,21,19,.30)
--accent:    #E4572E   (molten orange — CTAs, highlights, price)
--accent-hover: #C7431F
--accent-ink: #FFFFFF  (text on accent buttons)
--brass:     #B08D57   (secondary metallic accent, back controls, numerals)
--green:     #0C2E26   (dark chapters — deep racing green, NEVER pure #000)
--green-2:   #123D33
--success:   #4F7A45   (muted green, order/status only)
--radius:    4px
```

Rules:
- Body text minimum 16px, line-height 1.6. Secondary/muted text minimum
  14px, line-height 1.5. Never use grey-on-dark below the `--muted` token.
- Accent is used ONLY for: primary buttons, active nav/filter state, price
  highlights, links, and the cart count badge. Never as large backgrounds
  or body text.
- Product finish swatch colors are DATA (small swatches only), never UI
  chrome — the red `#D92323` finish swatch must not become a UI color.
- Generous spacing: section padding ≥ 96px desktop, cards ≥ 24px padding.
- Headings: tight letter-spacing (-0.02em), weight 600–700. Body: 400–500.
- Font: Inter Variable via `@fontsource-variable/inter` (bundled locally,
  no runtime CDN). System fallback stack.
- Focus states: visible 2px outline in accent on every interactive element.
- `prefers-reduced-motion`: disable parallax/auto-rotate/heavy motion.

## 4. Animation requirements (binding — user requirement)

Animations are a first-class feature, not polish. Nothing may feel static.

**Page transitions:** every route change animates (framer-motion
`AnimatePresence` + `motion.div` page wrapper: fade + slight y-rise,
~250–350 ms, ease-out). No hard cuts between pages.

**Clicks:** EVERY clickable element has press feedback — `whileTap={{ scale:
0.97 }}` (buttons, cards, tabs, swatches, nav links), plus hover lift
(`whileHover={{ y: -2 }}` on cards/buttons), visible active states, and
loading states on async buttons (spinner + disabled). Clicking anything on
any page must feel alive and responsive.

**Scroll:** varied, attractive scroll motion throughout —
- reveal-on-scroll for sections (`whileInView`, `once: true`, varied
  directions: fade-up, fade-left, scale-in — not the same animation twice in
  a row),
- staggered entrances for grids/lists (children stagger 60–90 ms),
- subtle parallax on hero/visuals (`useScroll` + `useTransform`, small
  range, disabled with reduced motion),
- a thin scroll-progress bar under the header,
- animated section transitions (dividers/headers animate in).
Each part of the page animates in differently as the user scrolls. Tasteful
and premium — never gimmicky. Animations must never block content or hurt
readability: reveals must not delay text visibility beyond ~500 ms and must
not hide content if JS/motion fails (keep content mounted; animate opacity
from 0.01, never `display:none` gating).

**Components:** cart drawer slides in from the right (spring), toasts slide
up bottom-right with auto-dismiss, skeleton loading states for shop/product
grids, image hover zoom (scale 1.04, 400 ms), smooth accordion/filter
animations, tab underline slide, quantity stepper micro-animation.

## 5. API contract (binding — backend implements, frontend consumes)

Base: `http://localhost:5000`. JSON, camelCase. Errors: RFC 7807
`ProblemDetails` (like BankCore). Pagination: `{ items, total, page,
pageSize }`. Money: integer dollars. All `/api/*` routes also work under
`/api/v1/*` (API versioning, default v1, same as BankCore).

### Auth — `/api/auth`
- `POST /api/auth/register` `{ name, email, password }` → `201`
  `{ user: { id, name, email, role }, token, refreshToken }`
  (password ≥ 8 chars, 1 letter + 1 digit; email unique; role Customer)
- `POST /api/auth/login` `{ email, password }` → `200`
  `{ user, token, refreshToken }`
- `POST /api/auth/refresh` `{ refreshToken }` → `200` `{ token, refreshToken }`
  (rotating: old refresh token is revoked, new one issued)
- `POST /api/auth/logout` `{ refreshToken }` → `204` (revoke)
- `GET /api/auth/me` (auth) → `{ id, name, email, role }`
- JWT: 15-minute access token, 7-day refresh token, SHA-256 hashed at rest,
  roles `Admin` / `Customer`. Demo users seeded (see §7).

### Catalog — `/api/products`, `/api/categories`
- `GET /api/products?search=&category=&minPrice=&maxPrice=&finish=&sort=&page=1&pageSize=12`
  `sort`: `featured` (default, seed order) | `price-asc` | `price-desc` |
  `name`. `finish` filters products having that finish key/name.
  → `{ items: [ProductSummary], total, page, pageSize }`
- `GET /api/products/{slug}` → full `ProductDetail`
- `GET /api/categories` → `[{ slug, name, productCount }]`
- `GET /api/vehicles` → `[{ slug, name }]` (the 4 vehicles)

`ProductSummary`: `{ id, slug, sku, name, short, category, categoryLabel,
system, price, unit, material, materialLabel, weightKg, stock, finishes:
[{ name, color, delta }], specStat: { value, unit, label } }`
`ProductDetail` = summary + `{ desc, overview, compareAgainst, vehicles:
["gt","roadster","suv","track"] }`

### Configurator — `/api/configurator`
- `GET /api/configurator/brake-kit` → `{ basePrice: 8490, productSlug:
  "ccb-x", groups: [{ key, label, options: [{ key, name, sub, priceDelta,
  code }] }] }` (the 5 groups from §2)
- `POST /api/configurator/brake-kit/price` `{ finish, rotor, pads, lines,
  service }` (option keys; missing = default first option) →
  `{ basePrice, selections: [{ group, option, priceDelta }], totalPrice }`
- `POST /api/configurator/kit/price` `{ items: [{ productSlug, finish,
  qty }] }` → `{ lines: [{ productSlug, name, finish, qty, unitPrice,
  lineTotal }], subtotal, discount, total }` (5% discount if all 5 kit
  products present, qty ≥ 1 each)
- `POST /api/configurator/brake-kit/add-to-cart` (auth or guest token) —
  same body as price + `{ qty }` → adds a cart line with
  `configurationJson` describing the selections; returns the cart.
  (Or: frontend may call price then `POST /api/cart/items` with
  `configuration` — backend must support `configuration` on cart items
  either way.)

### Cart — `/api/cart`
Identity: authenticated user (JWT) OR guest via `X-Guest-Token` header
(client-generated GUID, persisted in localStorage). On login, the frontend
sends the guest token and the backend merges the guest cart into the user
cart (`POST /api/cart/merge { guestToken }`).
- `GET /api/cart` → `{ id, items: [{ id, productSlug, name, finish,
  unitPrice, qty, lineTotal, configuration }], subtotal, itemCount }`
- `POST /api/cart/items` `{ productSlug, finish?, qty=1, configuration? }`
  → `201` updated cart (same product+finish+configuration merges qty;
  validate stock, 400 if insufficient)
- `PUT /api/cart/items/{itemId}` `{ qty }` → updated cart (qty 0 = remove)
- `DELETE /api/cart/items/{itemId}` → updated cart
- `DELETE /api/cart` → empty cart
- `POST /api/cart/merge` `{ guestToken }` (auth) → merged cart

### Checkout & orders — `/api/orders`
- `POST /api/orders/checkout` (auth) `{ shipping: { fullName, addressLine1,
  addressLine2?, city, postalCode, country }, payment: { method:
  "sandbox-card", cardLast4, cardholderName }, guestToken? }` →
  `201` `{ id, number, status: "Order placed", total, items, createdAt,
  payment: { status: "SandboxApproved", transactionId: "SANDBOX-..." } }`
  Rules: cart must be non-empty; stock is validated and decremented
  atomically; cart cleared; order number format `VLC-2026-0001` (sequential).
  **Payment sandbox:** no real money. Approve always, EXCEPT card number
  ending `0002` → 402 decline (`PaymentDeclined`). The frontend sends only
  `cardLast4` + a `cardToken` string (`"tok_visa_4242"`); the backend treats
  `tok_visa_0002` as decline. Never log/store full card numbers.
- `GET /api/orders` (auth) → my orders, newest first
  `[{ id, number, status, total, itemCount, createdAt }]`
- `GET /api/orders/{id}` (auth, own or Admin) → full order with items and
  `timeline: [{ step, label, at|null, done }]`
- `GET /api/orders/track/{number}?email=` (no auth) → `{ number, status,
  timeline }` (email must match the order's shipping email — the account
  email for logged-in orders; for guest checkout there is none, so guest
  checkout requires an email in the shipping form: `shipping.email`).
- Order status flow: `Order placed` → `In production` → `Quality check` →
  `Shipped` → `Delivered`. Statuses stored as enum strings.

### Wishlist — `/api/wishlist` (auth)
- `GET /api/wishlist` → `[{ productSlug, name, price, addedAt }]`
- `POST /api/wishlist` `{ productSlug }` → `201` (idempotent)
- `DELETE /api/wishlist/{productSlug}` → `204`

### Saved configurations — `/api/configurations` (auth)
- `GET /api/configurations` → my saved kits/brake configs
- `POST /api/configurations` `{ name, kind: "brake-kit"|"kit", payload }`
  → `201`
- `DELETE /api/configurations/{id}` → `204`

### Admin — `/api/admin/*` (AdminOnly)
- `GET /api/admin/products` (paged, incl. out-of-stock) · `POST
  /api/admin/products` · `PUT /api/admin/products/{id}` · `DELETE
  /api/admin/products/{id}` (soft-delete is fine; hard delete acceptable if
  no orders reference it — return 409 otherwise)
- `POST /api/admin/categories` · `PUT /api/admin/categories/{slug}` ·
  `DELETE /api/admin/categories/{slug}` (409 if products exist)
- `GET /api/admin/orders` (paged, filter by status) ·
  `GET /api/admin/orders/{id}` · `PUT /api/admin/orders/{id}/status`
  `{ status }` (must be a valid next-or-any step in the flow; validate enum)
- `GET /api/admin/stats` → `{ totalRevenue, orderCount, productCount,
  lowStock: [{ slug, name, stock }] }`

### Health / meta
- `GET /health` (liveness), `GET /health/ready` (incl. DB check) — same
  JSON shape as BankCore.

## 6. Frontend routes & pages

Router: `react-router-dom` v6+ with `AnimatePresence` route transitions.
API base from `VITE_API_URL` (default `http://localhost:5000`).
Auth state in a context; tokens in localStorage; silent refresh on 401
(same pattern as BankCore's `StoreApiClient`/`api.ts`).

- `/` Home — dark cinematic hero (`Precision in motion.` + CTA `Shop the
  collection` / `Build yours — Configurator`), scroll-progress bar,
  featured product (CCB—X), `The Collection` preview grid, `From the test
  cell` stat strip, configurator teaser, Field Notes preview, footer.
- `/shop` — filters (category pills, price range, finish, vehicle), search,
  sort, pagination, skeleton loading, staggered grid, hover-zoom cards.
- `/product/:slug` — 3D viewer (§8), finish selector (live material
  change + price update), spec stat, overview, stock, qty stepper, Add to
  cart (animated feedback + toast + cart badge bump), wishlist toggle.
- `/configure` — two tabs: `Brake kit` (CCB—X 5 option groups, live total,
  save configuration, add to cart) and `Full kit` (5 kit products with
  finish pickers, live total with 5% bundle discount, add kit to cart).
- `/cart` — cart page + slide-in cart drawer available site-wide.
- `/checkout` — shipping form (with email), sandbox card form (prefill
  hint `4242 4242 4242 4242`, note `Sandbox — no real payment`), order
  review, place order → `/order-confirmation/:id`.
- `/order-confirmation/:id` — confirmation + tracking link.
- `/account` — profile, orders list, order tracking timeline, wishlist,
  saved configurations.
- `/orders/:id` — tracking timeline (5 steps with timestamps).
- `/track` — public tracking by order number + email.
- `/stories` — Field Notes article list (static content from §2).
- `/login` · `/register`
- `/admin` — dashboard (stats), products CRUD, orders list + status
  changer. Admin-only route (redirect others).

Global: header (nav + search + wishlist/cart icons with animated badges),
footer, cart drawer, toasts, scroll-to-top on route change.

## 7. Backend structure & conventions (follow BankCore)

Solution `Veloce.sln` in `~/workspace/veloce-store-v3/`:
`src/Veloce.Domain` (entities, enums) · `src/Veloce.Application`
(interfaces, DTOs, services) · `src/Veloce.Infrastructure` (EF Core
DbContext, seed, security) · `src/Veloce.Api` (controllers, Program.cs,
middleware) · `tests/Veloce.Tests` (xUnit).

Copy these BankCore conventions (read
`~/workspace/dotnet-bank-api/src/BankCore.Api/Program.cs` — do not guess):
- Serilog console + rolling daily file (14 days, `Microsoft.*` → Warning);
  `ContentRootPath = AppContext.BaseDirectory`; fixed URL
  `http://localhost:5000` (appsettings `Urls`); `AddServerHeader = false`.
- Provider switch in `AddDbContext`: `Database:Provider` `Sqlite` (default,
  file resolved against exe folder) vs `SqlServer` (connection string from
  config) — env-var switch only, NO file edits. `EnsureCreated()` at
  startup, NO EF migrations.
- JWT auth exactly like BankCore: 15-min access + rotating 7-day refresh
  (SHA-256 hashed), `AdminOnly` policy + role policies, CORS origins from
  appsettings (include `http://localhost:5173`), rate limiting (5/min auth,
  100/min global, OPTIONS exempt), `/health` + `/health/ready`, API
  versioning (URL segment, default v1, plain `/api/...` also works),
  enums as strings in JSON.
- **Swagger fix (mandatory, do not deviate):** Swashbuckle **6.9.0**.
  Its bundled UI rejects openapi 3.0.4. Add the middleware BEFORE
  `app.UseSwagger()` that rewrites `"openapi": "3.0.4"` → `"3.0.1"` in
  `/swagger/v1/swagger.json` (copy the BankCore middleware verbatim,
  renaming BankCore → Veloce). NEVER use `options.OpenApiVersion` (does
  not exist in 6.9.0) or a DocumentFilter (does not compile).
- `public partial class Program {}` for WebApplicationFactory tests.
- `appsettings.json`: `Jwt` (Issuer `Veloce`, Audience `VeloceClients`,
  Key `Veloce-Demo-Key-Change-This-In-Production-0123456789abcdef` —
  DEV-ONLY default, public in the repo; a public deploy MUST override it
  with a strong random key via the `Jwt__Key` env var, and the API refuses
  to start in `Production` with the dev default still in place),
  `ConnectionStrings.Default = Data Source=veloce.db`,
  `ConnectionStrings.SqlServer = Server=localhost,1433;Database=veloce;User Id=sa;Password=<redacted>`,
  `Database.Provider = Sqlite`, `Urls = http://localhost:5000`,
  `Cors.AllowedOrigins = ["http://localhost:5000","http://localhost:5173"]`.
- Seed (`DbSeeder`, runs on startup, idempotent): the 12 products + 6
  categories + 4 vehicles + configurator groups + users below + 2 demo
  orders for the demo customer (one `Delivered`, one `In production`)
  so order history/tracking is visible immediately.
- Demo logins: `admin@veloce.local` / `Admin123!` (Admin) ·
  `user@veloce.local` / `User123!` (Customer). These are local-dev
  defaults, overridable via `Seed:AdminPassword` / `Seed:CustomerPassword`
  (env vars `Seed__AdminPassword` / `Seed__CustomerPassword`); a public
  deploy MUST set strong random values before the first start. The
  override only applies when the user is first created — an existing
  database keeps the password it was seeded with.
- xUnit tests (WebApplicationFactory or service-level): auth (register /
  login / refresh / wrong password 401), catalog filters + pagination,
  cart add/update/remove + stock validation, configurator price math
  (incl. −700 rotor and 5% kit discount), checkout happy path + decline
  card 0002, order tracking steps, wishlist add/remove, admin product
  CRUD + order status change + non-admin 403. 77 tests (run via the
  in-process harness on this Linux VM; `dotnet test` on Windows).
- `.github/workflows/ci.yml` on `master`: build + test (API) + `npm ci`
  + `npm run build` (web). `.gitignore`: `bin/ obj/ node_modules/
  *.db *.db-shm *.db-wal logs/`.
- `Dockerfile` (multi-stage, API) + `docker-compose.yml` (api + SQL
  Server 2022) modeled on BankCore's — nice-to-have, do not spend long
  on it; mark unverified (Docker cannot run containers on this VM).

## 8. 3D product viewer (frontend)

Real Three.js procedural models (no external model files). One builder per
type in `src/3d/models.ts`:
- `brake`: torus disc (dark metallic) + cylinder hub + box caliper in
  finish color, drilled-hole dots optional.
- `wheel`: torus rim + 5 spoke boxes + hub cylinder; finish changes rim
  color/metalness.
- `exhaust`: 2–3 bent tubes (TubeGeometry along a curve) + muffler
  cylinder + tip; finish changes tube tint.
- `turbo`: torus volute + cylinder compressor + intake pipe; finish
  changes housing color.
- `wing`: thin airfoil box (scaled, slight angle) + 2 swan-neck mounts +
  endplates; finish changes accent stripe color.
- `seat`: base box + backrest box (tilted) + side bolsters (small boxes);
  finish changes trim/stitch color.
Viewer: `OrbitControls` (drag rotate, scroll zoom, damping), auto-rotate
until first interaction, finish change animates material color (lerp), soft
studio lighting (key + rim + ambient), warm-paper stage (`#EDE9DF` — v3,
not the v2 dark stage), loading fallback. `prefers-reduced-motion`: no auto-rotate.
Scroll choreography: a `scrub` ref drives rotation Y and an `explode` ref
separates parts (product detail, chapter stage).
- `coilover`: spring helix (TubeGeometry) + damper body + mounts.
- `steering-wheel`: torus rim + 3 spokes + hub; finish changes rim color.
- `intercooler`: finned core box + end tanks + inlet/outlet pipes.
- `manifold`: plenum box + 4 curved runner tubes + flange.
- `differential`: gear housing + ring-gear torus + axle stubs.
- `headlight`: lens housing + LED segment dots + DRL strip.

WebGL context discipline (a real bug, found in verification 2026-12-06):
Chrome allows ~16 concurrent WebGL contexts per page. Home used to mount
16 viewers at once, so contexts were silently lost mid-scroll and a viewer
went blank until a refresh. `ProductViewer` therefore lazy-mounts — the
renderer is created only while the viewer is near the viewport
(`IntersectionObserver`, 600px margin) and torn down when it scrolls far
away — force-loses the context on teardown (`renderer.dispose()` alone does
NOT release it), re-initialises on `webglcontextlost`, and tracks its size
with a `ResizeObserver` instead of measuring once at mount.

## 9. Verification checklist (the integrator runs these)

- `dotnet build` + `dotnet test` pass; `npm run build` passes.
- API + frontend running; curl: `/health`, `/api/products`,
  `/api/products/ccb-x`, configurator price, register/login/refresh.
- Headless Chrome: home, shop (+filter), product page (3D canvas present,
  finish change updates price), add to cart, checkout (sandbox card),
  order in account + tracking timeline, admin product CRUD.
- Screenshots of key pages; LOOK at them: text readable at a glance,
  contrast good, no clipped/overlapping text, animations visible.
- If anything cannot be verified on this Linux VM, say so plainly.

## 10. README

`~/workspace/veloce-store-v3/README.md` (English, professional): what it is,
architecture, how to run on Windows (`dotnet run` API + `npm install` +
`npm run dev` web), demo logins, API summary, screenshots note.
