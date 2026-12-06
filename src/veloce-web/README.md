# VELOCE Web — React + TypeScript + Vite

The VELOCE v3 "Cinematic Edition" storefront: light-first warm-paper design,
chapter-based cinematic home journey, scroll-scrubbed Three.js product
viewers, configurator, cart, sandbox checkout, order tracking, wishlist and
admin area. Talks to the ASP.NET Core API at `http://localhost:5000`
(see `VITE_API_URL` in `src/api/client.ts`).

## Run it

```powershell
npm install
npm run dev
# → http://localhost:5173
```

## Build it

```powershell
npm run build
```

Motion: Lenis smooth scroll + GSAP ScrollTrigger + framer-motion.
`prefers-reduced-motion` disables smooth scroll, scrubbing and auto-rotate.
