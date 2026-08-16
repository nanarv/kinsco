# Mistakes

A running log of mistakes Claude made in this repo, so they don't repeat.

**Format:** one entry per mistake, newest at the top. Three lines, no more.

```
## <date> — <short name of the mistake>
**Did:** what I actually did wrong.
**Instead:** the rule to follow next time.
```

Only log real mistakes — something that was wrong, broke, or that Grace had to correct.
Not near-misses, not things I considered and rejected correctly, not general best practices.

---

## 2026-08-16 — Claimed `fill` images could have per-shape click areas
**Did:** told Grace that `pointer-events` on a `fill` image would scope clicks to the drawing; `fill` makes the `<img>` cover its whole container, so every hotspot swallowed the entire scene.
**Instead:** `fill` is for backgrounds only. Anything clickable gets an explicitly positioned box sized to its own artwork.

## 2026-08-16 — Added a route without checking `next.config.ts`
**Did:** planned `/townhall/feedback` as a new page while a redirect for that exact path still sat in `next.config.ts`, so the page was unreachable and the cause was invisible.
**Instead:** grep `next.config.ts` for the path before adding or restoring any route.

## 2026-08-14 — Pushed to `main` without being asked
**Did:** ran `git push` after committing, when the ask was only to commit.
**Instead:** commit locally and stop. Grace runs `git push` themselves. Never push unasked.
