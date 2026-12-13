# Adding and validating a case

New content is data: add one object to a file in `web/src/data/` with the same schema as the existing cases.
The player, timeline, source inspector, causes graph, alternatives and coverage read it without code changes.

## Minimum record (inventory-only)
```js
{ id: 'kebab-case-id', type: 'historical' /* historical | natural | thought | hypothetical | fiction */, ch: 5,
  pdf: [80, 81], print: L(`Dizin: …`, `Index: …`) /* only from the book's own index */,
  date: L(`…`, `…`), year: 1900, place: L(`…`, `…`), people: ['…'], title: L(`…`, `…`), summary: L(`…`, `…`),
  concepts: ['contingency'], status: 'book' /* checked | conflict | book | author | na */, pending: L(`what remains`, `what remains`) }
```
Summaries are original paraphrase — never book passages.

## Playable case (≥ 2 scenes)
Each scene: `id` (stable, never renamed once released — notes point to it), `date` (TR/EN), `year` (number) or
`dateNote: 'approx' | 'disputed' | 'unknown'`, `place`, `actors`, `observed`, `then` (known at the time),
`now` (known today), `visual` (representative/schematic, labelled in the UI), `refs` (at least one `{ s: 'book', pdf }`),
and `claims`. A claim has `tag` (`event` · `klaas` · `assume` · `conflict`), text, and `s` (source IDs from `SOURCES`).
A disputed claim adds `dispute: { open, scope?, accounts: [{ t, s }] }` with at least two accounts whose sources are
linked to the claim. Optional `rel: { sourceId: 'supports' | 'disputes' | 'mentions' }` records claim-specific relations.

Causes: `nodes` (`bg` · `decision` · `chance` · `outcome`, with `col`/`row` and optional `scene` index) and `edges`
(`a`, `b`, `tag`, `why` (TR/EN rationale), `s`). Branch points: `{ id, scene, q, change, branches: [{ id, title,
constants, firstEffect, amp, lim, extra (the extra assumption), why (why the outcome stays uncertain), reconverge }] }`
— at least two branches; no likelihood percentages.

## Sources and review states
`SOURCES[id] = { kind, status, title, url }` with `status` one of `book · cited · snippet · read · conflict ·
unreadable · inaccessible`. A search snippet is never promoted to `read`. For a new editorial check also record
`reviewedAt: 'YYYY-MM-DD'` and `reviewedWhat: '…'`.

## Validate
```bash
node scripts/validate-content.mjs && node scripts/build-web.mjs && node --test "tests/unit/*.test.mjs"
```
The validator fails on duplicate or missing IDs, unknown references, missing TR/EN text, scenes without a book page,
edges without an evidence category or rationale, branches without an assumption or uncertainty, and missing
translation keys. It also writes `dist/coverage.json`, the same numbers the Coverage view computes live.

Prioritise source-review gaps and well-evidenced cases. Keep `status: 'book'` until sources are actually read.
The four records marked `sensitive` stay inventory-only until their editorial format is chosen.
