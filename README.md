# Packet Relay

A mountain relay network is coming back online. Find a route for each dispatch before the links fill up. Packet Relay is a short, original browser puzzle with six maps, no downloads beyond the game itself and no account.

## Play

Open [`dist/index.html`](dist/index.html) in a current desktop or mobile browser. The file is self-contained and works offline. To run it from a local HTTP server instead:

```sh
python3 -m http.server 8021 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8021. To use the editable source page, run the same server without `--directory dist`.

Choose a dispatch on the control panel and tap a highlighted neighboring station to extend its path. A normal link carries one dispatch, and a double link can carry two. Connections are shared in both directions. You can use Undo, Clear route or Reset level freely. Transmit when all routes reach their marked goals. On a keyboard, Tab reaches every control, Enter activates it and arrow keys move between stations while a station is focused. A hint is available on each map.

## Build and test

Node.js 22.5 or newer is required for development commands. There is no dependency installation.

```sh
node scripts/build.mjs
node --test
npm run coverage
```

The build bundles the authored HTML, CSS, level data and engine into `dist/index.html`. The test suite validates a solution for every map and checks budget, crossing, reservation, capacity and route editing. The measured coverage scope and result are in [the coverage report](docs/COVERAGE.md).

## Development evidence

- [Product requirements](docs/PRD.md)
- [Development plan](docs/DEVELOPMENT-PLAN.md)
- [AI development notes](docs/AI-DEVELOPMENT.md)
- [Known limitations](docs/LIMITATIONS.md)

The Git history starts with requirements and follows the engine, authored maps, browser UI, build and review fixes.

## What it models

Stations, dispatches and geography are fictional. The capacity puzzle is an abstraction inspired by packet radio. The game does not interact with radio equipment, transmit packets or execute operating-system commands.
