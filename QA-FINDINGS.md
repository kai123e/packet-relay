# Independent AI QA findings

**Packet Relay · PWR Global Build Challenge, Season 1**

Reviewed on 7 December 2026 (Sydney) by a separate Codex QA agent. The development agent produced the game and made the source fix. The QA agent independently rebuilt, inspected and played the game. The two implementation snapshots checked were `2e87ca2deb8665cae4a94eb66398d0dfd379b53b` and `572a8fb621682895917281a561f23a6ff4495461`. The final checked build was generated from `572a8fb` and had SHA-256 `fa501532ec97f1f5d936f156e84c235b9f173bbb3fbb64fb07b4e626f0e33c43`.

## Finding and retest

**Completed routes lost their text history. Fixed and independently verified.** In `2e87ca2`, I completed the Moss → Pine → Beacon route. The dispatch panel showed “Route ready” and its accessible name omitted Pine. If a player needed to decide which reserved link to free, the completed route was available only as colored canvas lines. In `572a8fb`, I repeated the same route. The full chain was visible and present in the dispatch’s accessible name both before transmission with “Route ready” and after transmission with “Delivered”. At narrow width, I also verified the five-hop Moss → Juniper → Notch → Slate → Cairn → Lumen route fit in its dispatch card and appeared in the accessibility tree. No other gameplay blocker surfaced in the scenarios below.

## Clean build and automated checks

I extracted each committed revision into a separate local directory with `git archive <revision> | tar -xf - -C <empty-directory>`. For the final revision I ran:

```sh
node --version
node --test
npm run coverage
cp dist/index.html ../tracked-572a8fb.html
node scripts/build.mjs
cmp ../tracked-572a8fb.html dist/index.html
sha256sum dist/index.html
wc -c dist/index.html
```

Node v24.22.3 ran 10 tests successfully. The measured `src/engine.mjs` and `src/levels.mjs` both achieved 100% line, branch and function coverage. Browser rendering and input are outside that coverage denominator. The 37,912-byte generated HTML matched the tracked build byte for byte. A separate HTML parse found one inline script, one inline stylesheet, no resource URL attributes, and no obvious network API calls or stylesheet resource imports in the generated file.

I compared engine behavior with a separately written reference model over 32,400 deterministic move, undo and clear transitions, with 5,400 per level. The engine and reference model agreed on routes, completion and move status throughout. I also enumerated all simple station paths that fit each dispatch's hop budget, then counted combinations that respect each undirected link's capacity independently of the game engine. I used the following solutions in Chrome.

| Level | Valid route combinations | Example station paths in dispatch order |
| --- | ---: | --- |
| First Signal | 1 | Moss → Pine → Beacon |
| The Narrow Pass | 1 | Reed → Flint → Slate → Notch → Lumen<br>Aster → Juniper → Notch → Beacon |
| Double Span | 2 | Orchard → Cairn → Haven → Beacon<br>Moss → Cairn → Haven → Slate |
| Switchback | 2 | Pine → Cairn → Slate → Haven<br>Flint → Reed → Slate → Lumen<br>Aster → Cairn → Notch → Beacon |
| Crosswind | 4 | Aster → Pine → Cairn → Lumen<br>Moss → Pine → Cairn → Slate<br>Beacon → Upper → Pine → Reed |
| Last Light | 3 | Moss → Juniper → Notch → Slate → Cairn → Lumen<br>Flint → Notch → Slate → Reed → Cairn → Haven<br>Aster → Juniper → Reed → Haven |

## Browser exercises

I used Chrome to open the locally generated HTML through a private HTTP preview. I completed the six levels in the initial and final builds. In the initial clean game state I observed that later levels started locked and that transmission was disabled until the routes were complete. I exercised help and Escape, the hint toggle and expanded state, disconnected and over-budget moves, Undo, Clear, Reset and animated transmission. Arrow Up moved focus from Moss to Pine, Enter activated Pine and Space activated Beacon. Level 2 rejected a second packet on an occupied one-slot link and accepted it after rerouting the first dispatch. Level 3 accepted two packets on its reinforced link. After a reload, an unlocked level remained available. The last level displayed the final network-restored message and replay reset the routes while preserving access to the level.

In a 375-pixel iframe, Chrome reported 360 CSS pixels of layout width after accounting for its scrollbar. I completed the first level at that width and verified the dispatch panel stacked below the map without horizontal scrolling. In the updated build I entered the five-hop route on the final map at the same width. Its ten station button boxes were each 45 × 45 CSS pixels with no pairs overlapping. The route text fit within the card and remained present in its accessible name. The surveyed browser logs contained no error attributed to the game origin.

The browser checks covered Chrome, keyboard events, clicks, a narrow responsive layout and the Chrome accessibility tree. Physical touchscreen input, other browsers, assistive technology sessions and launching the file through `file://` were outside the exercised scenarios.

## Competition evidence

I checked sections 7–10 of the [official PWR rules](https://pwr.build/challenge/rules), version `s1-2026-11-25`. The repository contains the source, staged development history, product requirements, plan, automated tests, coverage report, this independent review, a playable build, run instructions and known limitations. `git diff --check f84622d..572a8fb` reported no whitespace issues. The history and AI development record identify the development role and the source change made in response to independent review. The single-packet tutorial, contested pass and reinforced link levels introduce distinct mechanics and lead to multi-route puzzles with an actual completion state. Public GitHub accessibility, entrant eligibility, entry declarations and the submitted links remain for submission verification.
