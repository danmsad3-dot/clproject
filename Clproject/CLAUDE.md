# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**KARDA** — Arabic RTL eCommerce front-end for a hibiscus (كركديه) product brand. Multi-page Bootstrap 5 static site. No build system or package manager — all dependencies via CDN. Serve via HTTP (not `file://`) due to root-relative asset URLs.

```bash
python -m http.server 8000
# open http://localhost:8000/
```

## File Structure

```
index.html      — Home: hero + searchable/filterable product grid
cart.html       — Cart: item list, qty controls, totals
login.html      — Auth: login + register tabs
checkout.html   — Checkout: customer form, payment, WhatsApp submit
admin.html      — Admin: stats, product CRUD, order management
style.css       — All shared styles (brand palette, Bootstrap overrides, dark mode)
main.js         — Shared runtime: Storage, Theme, CartCounter, NavAuth, Toast, LazyLoad, addToCart, renderProducts, injectNavbar
cart.js         — Cart page logic
auth.js         — Login/register validation and session
checkout.js     — Checkout form, order build, WhatsApp redirect
admin.js        — Admin CRUD, stats, order status
```

Assets (`logo.jpeg`, `2pacet.jpeg`, `5L.png`, `10L.png`) live at the project root and are referenced with root-relative paths (`/5L.png`).

## Architecture

### Shared navbar injection
Every page calls `KARDA.injectNavbar('pageKey')` on `DOMContentLoaded`, which writes the navbar HTML into `<div id="navbarPlaceholder">`. After injection, re-call `KARDA.Theme.init()`, `KARDA.CartCounter.update()`, and `KARDA.NavAuth.update()` — the navbar DOM doesn't exist until after injection.

### Global namespace
All shared logic lives on `window.KARDA`. Page-specific scripts (cart.js, auth.js, etc.) call into `KARDA.*` rather than duplicating logic.

### LocalStorage schema (prefix: `karda_`)
| Key | Shape |
|---|---|
| `karda_theme` | `"dark"` \| `"light"` |
| `karda_cart` | `[{ id, name, price, qty, image }]` |
| `karda_session` | `{ name, phone, email, loggedIn }` \| `null` |
| `karda_products` | `[{ id, name, desc, price, oldPrice, discount, image, stock, active }]` |
| `karda_orders` | `[{ id, date, customer, items, total, payment, status }]` |

`karda_products` is seeded from `KARDA.DEFAULT_PRODUCTS` in `main.js` on first load if absent. Admin edits persist to localStorage and are immediately reflected on the store page.

### Dark mode
Toggle adds/removes `body.dark`. All dark-mode rules are in `style.css` under the `body.dark` block. Any new themed surface needs a matching `body.dark <selector>` rule — otherwise it stays light in dark mode. Theme persists via `karda_theme` in localStorage.

### Brand palette
- Maroon: `rgb(31, 1, 6)` / CSS var `--karda-maroon`
- Gold: `rgb(204, 166, 117)` / CSS var `--karda-gold`
- Background: `rgb(243, 238, 234)` / CSS var `--karda-bg`

Use CSS variables for new rules. The existing hardcoded values in older rules are intentionally left as-is.

### Bootstrap RTL
Uses `bootstrap.rtl.min.css` — never mix with the LTR build. In RTL, `me-auto` pushes elements toward the right (the visual start), `ms-auto` pushes left. This is the opposite of LTR intuition.

### SweetAlert2 RTL
All `Swal.fire()` calls must include `customClass: { container: 'swal-rtl' }` to get correct Arabic text direction and Tajawal font.

### WhatsApp integration
`checkout.js` builds a formatted Arabic order message and opens `https://wa.me/<number>?text=<encoded>`. The phone number constant `WHATSAPP_NUMBER` at the top of `checkout.js` is a placeholder (`966500000000`) — replace with the real business number before going live.

### Admin auth guard
`admin.js` checks `karda_session.loggedIn` on load and redirects to `/login.html` if false. This is client-side only — suitable for the static prototype, must be replaced with server-side auth when Laravel is added.

## Responsive Breakpoints
- `max-width: 768px` — hero stacks, admin sidebar hides, summary unsticks
- `max-width: 480px` — hero font shrinks, cart items wrap

## Laravel Back-End (deferred)
The Laravel project will be created inside `g:\Clproject\backend\` in a future phase. The front-end is designed to swap `localStorage` calls for REST API calls with minimal changes.
