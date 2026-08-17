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

## 2026-08-16 — Narrowed the page column without checking what `auto-fill` grids did with it
**Did:** changed the shared content column to 1092px; the Creations grid's hardcoded `minmax(240px…)` no longer fit four columns, silently dropped to three, and every cookie photo got 28% bigger. The comment above that line even said it depended on the 1180 column, and I didn't grep for it.
**Instead:** after changing a container width, check every `auto-fill`/`auto-fit` grid inside it — column *count* is an output of the container, not a fixed property of the grid. Derive the floor from the width constant so it can't drift.

## 2026-08-16 — Put a `{/* */}` comment where an expression belongs, breaking the typecheck
**Did:** wrote a JSX-style comment on the line after `return (` and before the element, where `{…}` is read as an object literal, not as JSX — 10 parse errors in EventCardStack.
**Instead:** `{/* */}` only works between JSX children. Anywhere else — including between `return (` and the opening tag — use a plain `//` comment.

## 2026-08-16 — Verified a font size on a cloned element and got a misleading answer
**Did:** to prove two elements matched, cloned one out of its parent into a test strip — which broke the `font: inherit` chain it depended on, so it rendered at the wrong size and I nearly reported a mismatch that wasn't there. (`getComputedStyle(el).font` is also empty in Chrome, so a canvas check silently fell back to `10px sans-serif`.)
**Instead:** measure styles in place on the real element — compare the `getBoundingClientRect()` of a `Range` over the same letter in each. Never move an element to measure it.

## 2026-08-16 — Spaced icons by their box edge instead of their ink
**Did:** put the three social marks in a flex row with one `gap`, so the gaps looked uneven — each glyph's drawing sits a different distance inside its 24px viewBox.
**Instead:** when icons from different sources sit inline with text, space them by where the ink actually starts and ends, not by the SVG box.

## 2026-08-16 — Swapped a platform's logo for decorative Kinsco art
**Did:** used the round cookie badges for Instagram/TikTok/Substack in the Contact page's follow row, so the thing naming the destination was a generic drawing.
**Instead:** a link to somebody else's platform shows that platform's mark. House illustration decorates, it doesn't identify.

## 2026-08-16 — Backticks inside a `<style>{`...`}`` block broke the build
**Did:** wrote a CSS comment containing `` `normal` `` inside the template literal of a `<style>` tag, which closed the string early and 500'd the page with a confusing "Expected '</'" parse error.
**Instead:** no backticks in any CSS comment or value inside a `<style>{`…`}`` block — use single quotes.

## 2026-08-16 — Gave a static label the same styling as the button beside it
**Did:** styled the event card's "Pre-Orders Open" status as a red-filled pill, identical to the red-filled "Pre-Order Here" link on the same card, so a label that does nothing looked clickable.
**Instead:** filled red is reserved for things you can click. Non-interactive labels get text-only treatment.

## 2026-08-16 — Claimed `fill` images could have per-shape click areas
**Did:** told Grace that `pointer-events` on a `fill` image would scope clicks to the drawing; `fill` makes the `<img>` cover its whole container, so every hotspot swallowed the entire scene.
**Instead:** `fill` is for backgrounds only. Anything clickable gets an explicitly positioned box sized to its own artwork.

## 2026-08-16 — Added a route without checking `next.config.ts`
**Did:** planned `/townhall/feedback` as a new page while a redirect for that exact path still sat in `next.config.ts`, so the page was unreachable and the cause was invisible.
**Instead:** grep `next.config.ts` for the path before adding or restoring any route.

## 2026-08-14 — Pushed to `main` without being asked
**Did:** ran `git push` after committing, when the ask was only to commit.
**Instead:** commit locally and stop. Grace runs `git push` themselves. Never push unasked.
