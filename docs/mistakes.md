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

## 2026-08-14 — Pushed to `main` without being asked
**Did:** ran `git push` after committing, when the ask was only to commit.
**Instead:** commit locally and stop. Grace runs `git push` themselves. Never push unasked.
