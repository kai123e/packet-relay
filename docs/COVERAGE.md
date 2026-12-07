# Automated test coverage

Run `npm run coverage` to reproduce this Node test-runner report for the deterministic game engine and authored mission graphs. Browser rendering, styling and the build script are outside its denominator.

Measured with Node.js v24.22.3. Twelve tests passed. The suite exhausts all four mission decision trees, checks that both opening actions have viable wins, and verifies optimal beat counts of 4, 5, 7 and 7. Dedicated tests cover interference, unaffected movement and the beat spent during a jam.

| Production module | Lines | Branches | Functions |
| --- | ---: | ---: | ---: |
| `src/engine.mjs` | 100.00% | 100.00% | 100.00% |
| `src/levels.mjs` | 100.00% | 100.00% | 100.00% |
| All measured files | 100.00% | 100.00% | 100.00% |
