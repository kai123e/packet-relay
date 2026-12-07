# Packet Relay product requirements

Packet Relay is a browser puzzle about delivering messages across a fictional mountain relay network. A session takes about 10 minutes. It needs no real radio equipment or specialist knowledge.

## Player loop

Choose a dispatch and tap connected stations to draw its route. A route has a maximum number of hops. Each path consumes one slot on every link it uses. Standard links have one slot, while reinforced links have two. Multiple dispatches can share a station. The player can edit routes in any order, free a link with Undo or Clear, then transmit once all dispatches reach their destinations. Successful transmission reveals the next level.

## Acceptance criteria

- Six authored levels begin with one packet and build up to three competing for the same links.
- A first-time player can discover the source, destination and immediate valid choices on the first screen.
- The board and packet controls work with touch, mouse or keyboard. Each status is readable without distinguishing color.
- The route engine cannot exceed link capacity or a dispatch's hop budget, enter a nonadjacent station, revisit a station or transmit an incomplete batch.
- Changes never trap the player. A single route can be cleared and a level can be reset.
- A local playable build runs offline without an account, service, dependencies, fees, real network access or device permissions.
- Test and coverage reports can be regenerated locally. One verified solution exists for every authored level.

## Scope

Levels, call signs, geography and game mechanics are fictional. The game does not communicate over RF, model actual protocols, send messages or collect analytical data. A simple browser-local record of unlocked levels is sufficient. There is no multiplayer or globally shared leaderboard.

## Competition fit

PWR Global Build Challenge Season 1 evaluates gameplay, originality, polish and technical execution. This project is built by an AI development agent and submitted for a separate AI agent to independently evaluate the implemented build. The project records the resulting evidence without claiming approval or participation by a named entrant. [Official rules](https://pwr.build/challenge/rules)
