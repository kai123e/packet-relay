# Packet Relay: Night Channels product requirements

Packet Relay: Night Channels is a turn-based browser puzzle. Two radio broadcasts send every undelivered packet along the corresponding outgoing link on its current relay, or make it hold when there is no such link. Every packet moves on the same beat. Reaching its own target parks a packet for the rest of the mission. On the fourth board, simultaneous arrivals at the marked relay jam. Only those attempting entry hold, and the broadcast spends a beat.

## Player loop

1. See the results of both available broadcasts before choosing.
2. Broadcast Amber or Cyan using touch, mouse, or the keyboard.
3. Watch the packets move and see which docked, held or took a detour.
4. Land all the packets within the beat budget. Replay immediately for a better score or try the next board.

## Acceptance criteria

- The first screen is already playable. The opening choices produce different, visible positions and have viable winning continuations.
- Four authored missions introduce new routing tradeoffs and admit more than one winning sequence.
- The board displays directed links and distinguishes channels and packets by text plus shape or pattern.
- Both next-beat forecasts are readable alongside the corresponding controls.
- End states state the outcome clearly and provide a one-action restart. Best repeat scores use beat count, without a wall-clock timer.
- The game is playable offline from one HTML file, with no sign-in, external assets, dependencies or network activity.
- Tests cover the transition engine and exhaustively enumerate each authored board within its deadline.

The game's terrain, stations and packet rules are fictional. The radio motif is an abstraction, with no RF communication or operating-system control.
