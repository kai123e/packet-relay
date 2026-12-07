# Packet Relay: Night Channels

Two radio channels. All packets react on the same beat. Read both broadcasts, pick one and see whether the packets dock or take a detour. Four original boards build from two packets to overlapping routes, loopbacks and an interference relay.

## Play

Open [`dist/index.html`](dist/index.html) in a current browser. The HTML file works offline without an account or downloads beyond the file itself. To run a local server instead:

```sh
python3 -m http.server 8021 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8021. To use the editable source page, run the same server without `--directory dist`.

Broadcast **Amber** or **Cyan** using its control or the A/C keys. Every undelivered packet follows the chosen channel's outgoing arrow if there is one. Packets that reach their own destination stay put. When a matching link is unavailable, that packet holds while the beat still counts. Deliver all packets within the mission's beat budget. Select Restart or press R for an immediate replay. In Crosstalk, two or more simultaneous arrivals at the marked relay jam and hold at their sources. Other movements proceed and the beat counts. The mission tabs let you jump between all four boards.

## Build and test

Node.js 22.5 or newer is required for these commands. There is no dependency installation.

```sh
node scripts/build.mjs
node --test
npm run coverage
```

The build inlines the authored HTML, CSS, board data and game modules. The tests exhaust each mission's finite decision tree, verify the fastest clear and check that both opening broadcasts have winning continuations. The [coverage report](docs/COVERAGE.md) identifies the measured source files.

## Development evidence

- [Product requirements](docs/PRD.md)
- [Development plan](docs/DEVELOPMENT-PLAN.md)
- [AI development record](docs/AI-DEVELOPMENT.md)
- [Known limitations](docs/LIMITATIONS.md)

Night Channels preserves the original Packet Relay prototype in Git but replaces its path-drawing mechanic. Its maps, packets and rules are fictional. It does not interact with radio equipment or send network messages.
