# Kinsco — Requirements

**Status:** as-built summary, written 2026-08-13. Every requirement below describes behaviour
that exists in the codebase today, not a wish list. Anything known to be missing or wrong is
collected in [§14 Known gaps](#14-known-gaps).

Requirements are numbered by area (`EV-3`, `PO-7`) so they can be cited in issues and reviews.

---

## 1. Product summary

Kinsco is a Chicago pastry business that sells at pop-up events. The site does four jobs:

1. **Tells people where to find the next event** and takes pre-orders for it, paid by card.
2. **Admin console for management** — one admin console for events, menu, and orders.
3. **Cookie making game** — every pastry Kinsco has designed, and a public gallery of
   cookies customers have invented in the Cookie Factory.
4. **Ability for people to contact** — collaboration enquiries, per-pastry ratings, and general feedback.

### Actors

| Actor | How they're identified | What they can do |
| --- | --- | --- |
| Visitor | Nothing | Browse events, catalog, gallery; design a cookie; upvote; contact/rate |
| Customer | Optional account, or guest checkout | Place and pay for a pre-order |
| Admin | Single shared password | Everything in `/admin` |
| Cron | `CRON_SECRET` bearer token | Pickup reminders, stale-order cleanup |

### Stack

Next.js 16 (App Router, React 19) · Prisma 7 on Postgres (Neon) · Stripe hosted checkout ·
Vercel Blob for uploads · nodemailer over Gmail · sharp for image processing · Vercel Cron.
No CSS framework: inline styles plus shared constants in `src/lib/theme.ts`.

---

## 2. Site shell and navigation

- **SH-1** `/` is a door: the wordmark's "n" is a hinged panel that swings open and zooms
  into `/town`. The archived original homepage (hero + builder + gallery) stays reachable at
  `/archive/home`.
- **SH-2** `/town` is the hub, linking to Kinsco Cafe (`/events`), Production Lab
  (`/cookie-factory`), Townhall (`/townhall`), and Kin's Home (`/account`).
- **SH-3** `/townhall` links to About, Creations, and Contact.
- **SH-4** Every page shares a layout: mascot home link top-left (to `/town`, not the door),
  and a footer with the three social links and a Contact Us link.
- **SH-4a** Every page — public and admin — sits in one container, applied once in
  `src/app/layout.tsx`: a 1092px content column with 107px of side padding, centred once the
  window is wider than 1306px. Pages set vertical padding only and no horizontal padding of
  their own, so a heading on one page lands on the same left edge as a heading on any other.
  A page may cap itself *narrower* (About uses the 576px prose measure); the only way to go
  wider is `fullBleedStyle`, used by the door on `/` so its zoom can cover the window.
- **SH-4b** A top nav sits opposite the mascot: **Events**, **Cookie Factory**, **Account**.
  Both it and the footer end `EDGE_INSET_RIGHT` (48px) from the window, and the mascot starts
  `EDGE_INSET_LEFT` (32px) from it — the site's chrome hangs off the window, not off the page
  column, so nav and footer line up with each other rather than with the text between them.
  That is why both sit outside the container from SH-4a.
- **SH-4b-i** Events is both a link to `/events` and a dropdown: hovering it, or clicking the
  caret beside it, opens a box per event currently taking pre-orders, each linking to
  `/pre-order?event={slug}`. The list is fetched from `GET /api/events/open` when the dropdown
  first opens — not read in the layout, which would either freeze it into the statically
  rendered pages or pull every page into dynamic rendering. It shows "No pre-orders open right
  now" when the list is empty, and says so if the fetch fails; `/events` is always reachable
  either way. The menu stays up for 200ms after the pointer leaves and the gap between caret
  and panel is bridged, so travelling down to a box can't dismiss it on the way.
- **SH-4c** The nav is hidden on `/` (the door is a threshold, and the zoom fills the window)
  and everywhere under `/admin` (which has its own nav bar directly below it). The mascot shows
  on all of them. Like the footer, this is why `SiteNav` is a client component.
- **SH-5** The footer is suppressed on `/townhall/contact`, which carries its own follow
  links. This is the only per-route exception, and it's why `Footer` is a client component.
- **SH-6** All text is the Helvetica stack with site-wide optical kerning, −0.02em tracking,
  and compact leading; anything switching families resets both.
- **SH-6a** The site's furniture — nav links, the labels under the buildings on `/town`, the
  footer link, the event boxes in the nav dropdown — all use one treatment, `UI_TEXT`: medium
  weight (500) and the site's own tracking, sized per place from `UI_SIZE` (15px nav and town
  labels, 16px dropdown titles, 13px footer). Restored from the nav the site carried at
  `3c4eb7f`. Bold is reserved for page headings; the pre-order `<h1>` is the only one left.
- **SH-6b** Because the site's tracking and leading are declared in `em` on `<body>`, they
  resolve to fixed pixels there and are inherited as those pixels. Any element that sets its
  own `font-size` must restate `SITE_TRACKING` / `SITE_LINE_HEIGHT` to get the site's spacing
  at its own size.

---

## 3. Events (pop-ups)

- **EV-1** `/events` lists every pop-up that isn't `draft`, in admin-defined `sortOrder`.
- **EV-2** A pop-up has a customer-facing status, and the status alone determines the card's
  pill text and call to action:

  | Status | Pill | CTA |
  | --- | --- | --- |
  | `draft` | — | not listed at all |
  | `opening_soon` | "Pre-Order Opens {date}" (or dateless fallback) | none |
  | `open` | "Pre-Orders Open" | PRE-ORDER HERE → `/pre-order?event={slug}` |
  | `closed` | "Pre-Orders Closed" | none |
  | `walkup` | "Walk-Up Only" | SEE THE MENU |
  | `past` | "Past" | none |

- **EV-3** Cards show name, description, free-text date, time, location, one INFO paragraph,
  and a WHAT'S AVAILABLE list of featured items with per-item notes ("Weekend only", "×2 per
  box").
- **EV-4** Date and time are free text because some events publish ranges ("Pickup Sept
  12–13, 11 AM – 5 PM") rather than an instant. A separate real date (`eventStartDate`) is
  captured for scheduling and is the only field the reminder cron reads.
- **EV-5** Featured items (marketing) and orderable items (what you can buy) are independent
  lists. An item can be teased without being orderable, or orderable without being teased.

---

## 4. Pre-orders and checkout

- **PO-1** `/pre-order?event={slug}` serves the named event when its status is `open`;
  otherwise it falls back to the first open event, and shows "No pre-orders open right now"
  if there are none.
- **PO-2** The page shows the event's admin-authored rich-text intro, its orderable pastries,
  and its featured Sets (reusable bundles defined once on the Menu page).
- **PO-3** Quantities are chosen per pastry and per set. Sets have no server-side line
  concept — the client expands each set into its component `menuItemId`/quantity pairs and
  merges them with individually chosen items, so the order only ever contains real menu items.
- **PO-4** Checkout requires a name and a valid email; phone is optional. Guests can order
  without an account.
- **PO-5** A customer may sign up or log in from within the pre-order form. A logged-in
  session pre-fills the contact fields and attaches `customerId` to the order — read from the
  verified session cookie only, never from the request body.
- **PO-6** **The server is the only source of pricing.** It re-reads each `MenuItem`, rejects
  anything inactive or unknown, computes the subtotal, and adds 10.25% tax (Chicago). Nothing
  the client sends about money is trusted.
- **PO-7** **Nothing is written to the database before payment.** `POST /api/checkout` prices
  the cart and creates the Stripe Checkout Session; the cart itself lives in that session —
  each line item carries its `menuItemId` in the ad-hoc product's metadata, and the buyer's
  details ride in the session metadata. An abandoned checkout therefore leaves no order, no
  pending row, and nothing to clean up.
- **PO-8** Tax is its own line item on the session (marked `kind: 'tax'`), so the lines
  necessarily sum to the amount charged and the Stripe receipt reads correctly.
- **PO-9** On success Stripe returns to `/pre-order/confirmation?session_id=…`, which confirms
  with Stripe that the session is paid and then finalizes the order — so the pickup code
  appears immediately, without waiting on a webhook.
- **PO-10** No email is ever sent for an unpaid checkout, because no order exists to confirm.

---

## 5. Order lifecycle

- **OR-1** **An `Order` row means money changed hands.** It is created once, by
  `finalizeOrderFromSession()`, only after Stripe reports the session paid — with status
  `PAID`, `paidAt`, the payment provider, and the Stripe session and payment-intent ids.
- **OR-2** Order lines are rebuilt from the paid session's line items, using the amounts
  actually charged rather than a fresh `MenuItem` read: a price edited between checkout and
  finalization must not change what the customer's receipt says. Each line still stores its
  own name and unit-price snapshot.
- **OR-3** Both the webhook and the confirmation page call the same finalizer, because either
  can arrive first. `Order.stripeSessionId` is unique, so the race is settled by the database:
  the loser catches the conflict and reads the winner's row. Verified — four finalize attempts
  on one paid session produce exactly one order.
- **OR-4** Only the call that actually inserted the row sends the confirmation email, so
  Stripe's retries and page refreshes can't send a second one. Success is stamped on
  `Order.confirmationEmailSentAt`; a failure leaves it null, which the admin orders table
  surfaces as something to resend.
- **OR-5** Every order gets a 6-character pickup code from a 31-character alphabet that
  excludes `0/O` and `1/I/L`, because it is read aloud and hand-typed at a pop-up table. Codes
  are unique; a collision retries up to 5 times.
- **OR-6** `/api/webhooks/stripe` verifies every payload against `STRIPE_WEBHOOK_SECRET` using
  the untouched raw body, and refuses to run at all if the secret is unset. This is the only
  thing between a public URL and "create a paid order". `checkout.session.completed` is the
  only event handled — expiry needs no handler now that an abandoned checkout writes nothing.
- **OR-7** Statuses are `PAID`, `CANCELED`, `REFUNDED`, set by an admin after the fact.
  `PENDING_PAYMENT` remains in the enum only for rows written before orders became paid-only;
  nothing creates it, and the admin order table and CSV export both exclude it.
- **OR-8** Emails sent: order confirmation (items, subtotal, tax, total, pickup code, event
  details), status change (paid/canceled/refunded), and a pickup-day reminder.
- **OR-9** Email sends never throw. They return success, and callers persist that, because for
  a confirmation the email *is* the deliverable.

---

## 6. Scheduled jobs

- **CR-1** One cron, `/api/cron/event-reminders`, runs daily at 06:05 UTC — a fixed offset
  chosen to land just after midnight in `America/Chicago` in both DST states, since Vercel
  schedules are UTC-only.
- **CR-2** It requires `Authorization: Bearer $CRON_SECRET`.
- **CR-3** For each pop-up whose `eventStartDate` is today and whose `reminderSentAt` is null,
  it emails a pickup reminder to every **PAID** order — never to unpaid ones, which would
  promise food nobody was charged for.
- **CR-4** A missed window (event date already past) is stamped handled without sending; a
  "pickup today" email for a finished event would only confuse people.
- **CR-5** It also deletes audit entries older than the retention window (AU-8). The old
  stale-unpaid-order sweep is gone: there are no unpaid orders to sweep.

---

## 7. Customer accounts

- **CA-1** Accounts are optional and exist only to speed up checkout. Signup and login are
  reachable from inside the pre-order form; there is no standalone account area.
- **CA-2** Passwords are hashed with scrypt (per-user random salt) and compared in constant
  time. Sessions are HMAC-signed cookies valid 30 days.
- **CA-3** Every session check re-reads the customer row and compares `tokenVersion`, so
  bumping it (on a password change) invalidates outstanding cookies without a sessions table.
- **CA-4** `passwordHash` never leaves the server; responses use a narrowed public shape.
- **CA-5** Orders placed while logged in are linked to the account.

---

## 8. Cookie Factory and gallery

- **CF-1** `/cookie-factory` is a builder: pick one base dough, up to 3 mix-ins, and an
  optional topping, each with shade/flavor variants. Up to 6 pieces per flavor family can be
  scattered, each at a randomized offset inside the cookie's radius.
- **CF-2** Allergens are derived from the chosen flavors on top of the dough's own, never
  hand-maintained.
- **CF-3** "Bake" is the commit: until it's pressed there is no spec sheet. The sheet shows
  components, allergens, and a derived weight, and its catalog number reads PENDING until the
  database assigns a real one.
- **CF-4** Saving asks for a cookie name (≤60 chars), a creator name (≤40), and an optional
  email — kept solely so the "we'll email you if it gets baked" promise can be honoured. The
  email is never published.
- **CF-5** The preview is rendered client-side to a PNG at 2× 380px, posted as a data URL,
  validated, and re-encoded server-side to a bounded 760px WebP in Vercel Blob. The recipe is
  validated against the live catalog before it's stored, so a hand-rolled POST can't persist
  something the site can't render.
- **CF-6** Each saved cookie gets `CK-0001`-style number from a Postgres sequence, not a
  count, so simultaneous saves can't collide and a deletion can't hand its number on.
- **CF-7** The blurb is snapshotted at save time; retiring a flavor from the catalog must not
  blank an existing card.
- **CF-8** The gallery shows newest first — it's a record of what people made, not a
  leaderboard — with image, name, blurb, SKU, creator, and vote count.
- **CF-9** Upvoting is anonymous, limited to **one vote per browser per rolling 24 hours
  across the whole gallery**. Spending it dims every other card, and the button renders in its
  true state on first paint rather than letting someone click into an error.
- **CF-10** The voter identity is an opaque random id in a 400-day httpOnly cookie —
  a browser, not a person. A salted IP hash (max 10 votes per window, no raw addresses stored)
  is a backstop against clearing cookies in a loop, not a real limit.
- **CF-11** A signed-in admin sees a remove control on each card; removing deletes the row and
  its blob together.

---

## 9. Creations catalog

- **AR-1** `/townhall/creations` shows every pastry on the menu — photo, name, description,
  and a catalog number — read live from the same `MenuItem` rows the admin edits.
- **AR-2** It is deliberately **not** filtered by `isActive`: a retired pastry is exactly what
  a creations page is for.
- **AR-3** Catalog numbers are derived per category from the name: cookies run `CK-001…`,
  buns `BN-001…` (including Japanese Kare Pan, matched on "pan"), and anything else falls back
  to `KC-`. Numbers are assigned in creation order, so reordering or renaming the menu leaves
  them alone.
- **AR-4** Names are set on photographed strips of masking tape, cut to the width of each name
  and tilted slightly, cycling six real tape cutouts so no two neighbours match.
- **AR-5** Items without a photo sink to the bottom and render as label-only cards. The grid
  breaks to a fresh row where that run starts, at whatever column count is in effect.
- **AR-6** Four columns at desktop width, two on a tablet, one on a phone; photos are 70% of
  their column so the page reads as a catalog of specimens rather than a set of hero shots.

---

## 10. Contact and feedback

- **CT-1** `/townhall/contact` carries two forms in identical boxes. `/townhall/feedback` and
  `/feedback` redirect here.
- **CT-2** **Contact** (primary) asks "What's on your mind?" and **requires** a message, a
  name, and a valid email — a collaboration offer with no way to answer it is dead on arrival.
- **CT-3** **Feedback** (secondary) requires choosing a menu item and a score out of 10; the
  note and the contact details are optional, because a rating is worth having anonymously.
- **CT-4** The score is ten toggle buttons, one gesture to record, with the state exposed to
  assistive tech.
- **CT-5** The pastry dropdown is built from active menu items in menu order, so something
  added today can be rated today.
- **CT-6** An optional email that has been typed but isn't a valid address blocks the send —
  a typo shouldn't silently cost someone their reply.
- **CT-7** Both forms post to one endpoint, which validates per kind, **looks the pastry name
  up server-side** rather than trusting the request, and emails the team with the rating in
  the subject (`Turon Cookie — 8/10 from Grace`). Reply-to is the sender's address when given.
- **CT-8** Between the two forms sits "Follow us here:" with Instagram, TikTok, and Substack,
  each named beside a circular badge icon, standing in for the hidden footer.

---

## 11. Admin console

- **AD-1** Everything under `/admin` and `/api/admin` is gated in the proxy (Edge) layer by an
  HMAC-signed session cookie, 30-day lifetime, from a single shared password. Unauthenticated
  page requests redirect to `/admin/login`; API requests get a 401. This is intentionally the
  whole auth model: one owner, no user or role table.
- **AD-2** **Events:** create, edit, reorder, and delete pop-ups; set status, date/time text,
  the real start date, location, INFO note, "pre-order opens" text, and a rich-text pre-order
  intro (authored with the same stylesheet the live page uses, so what you type is what ships).
- **AD-3** **Per-event lists:** attach featured items (with notes), orderable items, and
  featured sets, each from a dropdown of existing menu records, each independently ordered.
- **AD-4** **Menu:** create, edit, reorder, delete menu items — name, description, price,
  photo, active flag. Photo uploads go through the shared image pipeline.
- **AD-5** **Sets:** define reusable bundles with an explicit price (a bundle is usually
  discounted against the sum of its parts) and their component items and quantities.
- **AD-6** **Orders per event:** table of every order with items, totals, status, pickup code,
  and whether the confirmation email actually went out. Admins can cancel an order and resend
  a confirmation.
- **AD-7** **CSV export** of an event's orders, written by a small dependency-free RFC-4180
  writer.
- **AD-8** **Gallery moderation:** remove any submitted cookie.
- **AD-9** **Activity:** the audit trail (§12), the only read-only page in the console.

---

## 12. Audit trail

- **AU-1** Every state-changing action in the admin console, plus checkout and account
  sign-ins on the public site, writes one `AuditLog` row: timestamp, dotted action name, actor
  type, actor label, actor id where known, IP address, user agent, target model and id, a
  human-readable summary, and action-specific details as JSON.
- **AU-2** Actions recorded: admin sign-in, **failed** admin sign-in, sign-out; event create /
  update / delete and per-event item attachment changes; menu item create / update / delete;
  set create / update / delete and content changes; image uploads; order status changes
  (cancel/refund) and confirmation resends; order CSV exports; gallery cookie removals;
  pre-order checkout started; order paid; customer signup and login.
- **AU-3** Failed sign-ins are recorded deliberately. With one shared password, a run of them
  from one address is the only available signal that someone is guessing at it.
- **AU-4** Attribution is whatever the request offers. The console has a single shared
  password and no usernames, so an admin entry is identified by its IP and user agent; a
  customer entry carries their email and customer id; a guest carries the email they typed.
- **AU-5** **This is the one place a raw IP address is stored** (contrast SEC-3). A hash
  answers "was this the same voter twice?", but an audit trail has to answer "who did this?",
  and a hash cannot be read back. Visible to admins only.
- **AU-6** Recording is best-effort and never throws: the action being described has already
  happened, and refusing to cancel an order because a log insert failed would be worse than a
  gap in the log. Failures go to the server console.
- **AU-7** `preorder.checkout_started` is written before the customer leaves for Stripe, so an
  intent to pay is on the record even when payment never completes — the only trace an
  abandoned checkout leaves. It shares a `stripeSessionId` with the later `order.paid` entry,
  which is how the two are joined (the paid entry has no IP of its own: it is written from a
  webhook or a return trip, not from the user's request).
- **AU-8** Entries are kept 180 days and then deleted by the daily cron — long enough to
  investigate a dispute a season later, short enough that the table isn't an indefinite
  archive of addresses.
- **AU-9** Bulk reordering (a `sortOrder`-only edit) is not recorded. The table editors fire
  one per row on every drag, and they would bury everything worth reading.
- **AU-10** `/admin/audit` ("Activity" in the admin nav) lists entries newest-first, 50 per
  page, filterable by action, showing time in the event's timezone, the summary, the target,
  and the actor's label and address.

---

## 13. Cross-cutting requirements

### Images and storage

- **IM-1** Staff upload straight from a phone — a 5–15MB, 4000px photo shown at ~80px. Every
  upload is validated (image only, ≤25MB) and re-encoded to a ≤1200px WebP at quality 82
  **before** it reaches storage, so an oversized original can never enter the system. EXIF
  orientation is honoured, then metadata stripped.
- **IM-2** SVGs pass through untouched — they're vector logos, and rasterizing them would make
  them both bigger and worse.
- **IM-3** Blobs are namespaced by origin: `menu-images/`, `preorder-images/`,
  `gallery-cookies/`. A pruner sweeps the first two against every place the site renders an
  image; gallery blobs are instead deleted alongside their row.

### Security and privacy

- **SEC-1** Prices, order contents, customer identity, and rated-item names are all resolved
  server-side. No client-supplied total, id, or label is trusted.
- **SEC-2a** Unpaid checkouts are not persisted at all, so the database holds no record of
  carts that were never bought, and the admin's order views can only show real sales.
- **SEC-2** Stripe webhooks are signature-verified; the cron is bearer-token gated; admin
  routes are gated before they run.
- **SEC-3** IP addresses are stored hashed and salted everywhere except the audit trail,
  which needs them readable to be worth having (AU-5). The gallery's vote limiter keeps only
  hashes.
- **SEC-4** Emails collected for a promise (gallery bake notifications) are never rendered
  publicly; the gallery's read path excludes the column.
- **SEC-5** Secrets required in production: `DATABASE_URL`, `ADMIN_PASSWORD`,
  `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`, `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET`, `GMAIL_APP_PASSWORD`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`.

### Responsive layout

What is true today, as built. The site is designed desktop-first; see [gap 13](#14-known-gaps)
for what a phone pass has to change.

- **RS-1** Next.js emits the default `width=device-width, initial-scale=1` viewport meta, so
  pages do reflow to the device width rather than being scaled down. No custom `viewport`
  export overrides it.
- **RS-2** Card and tile grids that use `repeat(auto-fit/auto-fill, minmax(240–280px, 1fr))`
  reflow on their own at any width: `/town`, `/townhall`, the creations catalog (AR-6), and the
  gallery. These need no further work.
- **RS-3** Two breakpoints exist in the whole codebase, both inline `<style>` blocks on the
  events route: `src/app/events/page.tsx:56` (620px) and `src/components/features/events/EventCardStack.tsx:53`
  (700px, stacks the card head and re-aligns the date block left). Everything else is
  fixed-ratio.
- **RS-4** The Cookie Factory's drag uses Pointer Events with `touch-action: none` on the
  draggable pieces (`src/components/features/builder/CookieBuilder.tsx:900,913`), so dragging
  works under touch. Its *layout* does not (gap 13).
- **RS-5** Text sets its own line spacing wherever it can wrap. The body default is tighter
  than the font size (SH-6), which collides on a wrapped line, so wrapping blocks override it
  and the admin console overrides it wholesale at `src/app/admin/layout.tsx:8`.

### Rendering

- **NF-1** Any page reading the database is `force-dynamic`, so an admin edit is visible on the
  next visit rather than the next deploy.
- **NF-2** Historical records never re-read live rows: order lines keep name and price
  snapshots, gallery cards keep their blurb.

---

## 14. Known gaps

Not defects in what's described above — work that isn't built, or is built inconsistently.

1. **Set prices are display-only.** The pre-order page shows a set at its own
   `Set.priceCents`, but submits the expanded component items, and the server prices those at
   list. Any set discounted against the sum of its parts will therefore be **charged more than
   the page quoted**. Either the order needs a set line concept or the server needs to
   recognise bundles.
2. **`opening_soon` has no "get notified" path.** The status renders a date and nothing to act
   on, by design, until a notify feature exists.
3. **`Customer.rewardsPoints` is unused.** The column exists; no earn or redeem rules do.
4. **No customer account area** — no order history, no password reset, no profile. Accounts
   only pre-fill checkout.
5. **Contact and feedback submissions aren't stored.** They're emailed and nothing else, so
   ratings can't be aggregated or trended per pastry. Persisting them would make "average
   score by item" possible.
6. **Creation numbers shift on deletion.** They're derived from creation order, not a stored
   column, so deleting an item renumbers everything after it. Fine for a web page; needs a real
   autoincrement column before any number goes on packaging. Note also that `CK-` is shared
   with gallery cookies (`CK-0001`, four digits) — same prefix, different catalog.
7. **Eight of seventeen menu items have no photo.** Two unused photo files sit in `public/`
   (`photo-chocolatechip.webp`, `photo-dalgona.webp`) that look like they were meant for menu
   rows but aren't attached to any.
8. **Admin auth is a single shared password** with no rate limiting or lockout. Failed
   attempts are now recorded (AU-3), so the trail would show a guessing run after the fact,
   but nothing stops one while it's happening.
9. **Six legacy `PENDING_PAYMENT` rows** remain in the development database from before orders
    became paid-only. They're hidden from the admin table and the CSV export rather than
    deleted; production should be checked for the same and cleared deliberately.
10. **The audit trail is append-only by convention, not by permission.** The app never updates
    or deletes an entry (except retention pruning), but the database user could. A truly
    tamper-evident trail would need append-only grants or an external sink.
11. **No automated tests.** Verification today is typecheck, lint, and manual browser checks —
    including, for the paid-only order flow, a real test-mode card payment driven end to end.
12. **The site is not ready for phones.** It is built desktop-first and has two breakpoints in
    total (RS-3). Nothing below is a rewrite — they're mostly one-line collapses — but they
    should be done together, against a real device width (375–430px), before the site is
    handed to anyone on a phone. In rough priority:

    1. **The 107px page gutter** (`PAGE_GUTTER`, applied in `src/app/layout.tsx`) is on every
       route, and it got worse when the per-page paddings were folded into it (SH-4a): on a
       390px phone it now spends 214px — over half the screen — on empty margin. It needs to
       shrink at narrow widths. One change, every page improves, so do it first and re-check
       the rest after.
    2. **The expanded event card overflows its own border.** Its body is a fixed
       `1.15fr 1fr` grid (`src/components/features/events/EventCardStack.tsx:135`) that never
       collapses, so the INFO column runs off the right edge below ~500px. The card head
       already stacks at 700px (RS-3); the body has to follow. **This is the worst-looking
       break on the public site** — `/events` is also the page most likely to be opened from a
       phone, at a market, standing in front of the table.
    3. **Checkout contact fields are three across** (`src/components/features/preorder/PreorderForm.tsx:429`,
       `1fr 1fr 1fr`) and the pre-order sections carry a further 44px of inner padding. Name /
       email / phone have to stack. This is the revenue path, so it ranks above everything
       cosmetic.
    4. **Order-row tables use fixed pixel trailing columns**
       (`src/components/features/preorder/preorderElements.tsx:40,127`) for the quantity
       controls. Check they don't squeeze the item name to nothing at 375px.
    5. **The Cookie Factory is desktop-only in layout**: a three-column
       `1fr auto 1fr` shell (`src/components/features/builder/CookieBuilder.tsx:657`), a fixed
       380px preview (`:863`), and ~10 absolutely positioned decorations at hardcoded offsets.
       Dragging itself already works on touch (RS-4). Decide deliberately whether this becomes
       a stacked phone layout or shows a "best on a larger screen" note — it is the one
       surface where "make it responsive" is a real design question, not a CSS fix.
    6. **The admin console assumes a wide window.** The orders table is a seven-column grid
       (`src/app/admin/popups/[id]/orders/page.tsx:110`), audit is four
       (`src/app/admin/audit/page.tsx:85`), and the event editor has fixed 220px inputs
       (`src/components/features/admin/EventCardEditor.tsx:368-381`). Lowest priority for
       polish, but worth deciding: an admin at a pop-up may well need to look up an order on
       a phone, and if so the orders table is the one screen that must work.
    7. **Decide where the breakpoints live.** Two inline `<style>` tags on one route (RS-3)
       won't scale to the above. With no CSS framework and inline styles everywhere
       (§1 Stack), the options are a small set of shared breakpoint constants used in inline
       `<style>` blocks, or a handful of real classes in `src/styles/globals.css`. Pick one
       before writing the seven fixes, or they'll each invent their own.
