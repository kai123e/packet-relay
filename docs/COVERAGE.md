# Automated test coverage

Run `npm run coverage` to reproduce the measured report. The command uses the built-in Node test runner and restricts its coverage denominator to the deterministic production engine and authored level data. Browser rendering, styling and the build script are outside this report.

Measured with Node.js v24.22.3. All 10 tests passed, including one verified solution for each of the six maps.

| Production module | Lines | Branches | Functions |
| --- | ---: | ---: | ---: |
| `src/engine.mjs` | 100.00% | 100.00% | 100.00% |
| `src/levels.mjs` | 100.00% | 100.00% | 100.00% |
| All measured files | 100.00% | 100.00% | 100.00% |
