# MOMOKAGU COLLECTION — append-only expansion system (7.1)

The 500 existing cards remain the permanent baseline. The actual gacha engine, collection, exchange, series filters, rates and draw results all read the same in-memory CARDS/WORLDS arrays.

## To release another permanent pack

1. In the data-only module `collection-expansions.js`, append a new object to the exported array; do not remove previously released packs or edit historical IDs. Each pack includes `id` (unique lowercase slug), `ready: true`, `worlds: []` (only newly introduced worlds), `cards: []` and `assets: {}`.
2. Number cards consecutively, starting at c501. A new world index is appended after the previous indexes. Card fields: id, no, w, name, desc, r, art (c501.webp), kind (character for characters, illustration otherwise), category (character, item, scenery, city or heritage); optionally country, officialName, source (HTTPS), designEffect. A new world requires unique name, desc, color (#RRGGBB), url (HTTPS or empty), art referencing one of its cards; include at least one SR-or-higher card for the tenth-pull guarantee.
3. Save each unique WebP in `assets/expansions/c501.webp`, etc. Map each exact card ID to its matching absolute local path in the manifest. Max 2,000 cards and 100 new worlds per pack (multiple packs allowed). Existing artwork paths and IDs remain unchanged.
4. Test with `node tests/v70-assets.test.cjs` and `node tests/v71-catalog.test.cjs`. Publish the manifest and WebP files in a single commit/deployment after checks pass. Do not publish draft packs.
5. The Worker injects expansion data in the HTML from the same release; no extra catalog endpoint or manual pool edits needed. The new cards enter all applicable permanent pools and the corresponding series pool automatically, while the rarity weights and limited events stay unchanged. Newly loaded sessions get the updated catalog; active sessions can continue on their currently loaded version and update on reload. This is not a live mutation of a currently executing draw.

Invalid, duplicate or incomplete packs are rejected before mutating the core catalog; existing cards continue. An unavailable illustration falls back visually without changing ownership. Unknown future IDs remain in saves on an older release; old collection achievements keep their original required cards. If a draw fails before committing, its coins/tickets/ownership are restored and the game unlocks.

The initial 7.1 manifest is empty on purpose: the user has authorized a 500-card catalog plus the expansion mechanism, not more cards yet. Existing seasonal events remain separately managed. Runtime validation cannot check whether every binary image exists before load; the release asset test checks that. No change to economy, storage key or user save is intended.
