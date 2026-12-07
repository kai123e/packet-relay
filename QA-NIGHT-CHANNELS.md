# Independent Night Channels playtest and QA

Reviewed by a Codex playtest and QA agent separate from the implementation agent. I evaluated the running Chrome builds through the game interface, then independently rebuilt the frozen source. The builder supplied sample routes for the first three missions in freeze notifications. I used different routes in the browser. The first three missions therefore provide independent execution and observations, with known route examples before play.

## Gameplay assessment

The first accepted broadcast produces immediate feedback. Two packet tokens move, the beat counter spends a step and both cards update their next forecast. In Two to Tango, pursuing one packet’s docking cue moved the other backward. I alternated channels to a loss, used Play again to get a two-star clear, then replayed to earn three stars with a different opening. That improvement had a clear reason and took one button to try again.

Counterflow in `ce3b669` accepted a first move that docked two of its three packets, leaving an ordinary single-packet route. In `8b3bbe7`, this opening kept all three in play. I cleared the revised mission in six broadcasts with the packets docking on beats 4, 2 and 6. Knowledge of the immediate outcomes helped, while the win still depended on what those outcomes enabled two or three beats later. In Parallax, I deliberately took an early dock for Dash while setting the other packets back. I recovered the original attempt on the last beat and improved the run on the release candidate.

The two-channel action gives the packet theme a role in each choice. The previous Packet Relay prototype mostly involved choosing one packet and extending its path. Its opening's only valid route was apparent from the map. I found the first substantial conflict in its second mission. Night Channels gave me a reason to change my plan in its first mission. The short, authored campaign and fixed action vocabulary still limit replay once the player knows the patterns.

The PWR panel weights gameplay and fun 40%, creativity and originality 30%, polish and presentation 20%, and technical execution 10%. One reviewer's assessment can guide a release decision. Verified community votes account for a separate 30% of the contest score. [Official rules, §10](https://pwr.build/challenge/rules)

## Observed issues and verified changes

| Observation | Independent verification |
| --- | --- |
| `ce3b669` sometimes discarded rapid follow-up inputs during a broadcast animation with no visible indication that input was locked. | `8b3bbe7` showed the selected channel **On air** during the transition and disabled both controls. The complete eight-broadcast follow-up run on `f72b20d` did not lose clicks. |
| A loss gave a generic instruction to change the order. | `8b3bbe7` named Pip’s current station, Ridge, and its destination, Peak. The roster identified that Dot had already docked on beat four. R restarted in one action. |
| Onboarding implied that every packet physically moved even when a forecast said it would hold. | `f72b20d` said all packets react on the same beat and showed hold versus movement separately in each card. |
| Changed Counterflow goals still showed the prototype's five-beat, three-star record. | With the prototype records present in the same Chrome origin, `f72b20d` opened with all three missions uncleared. A fresh six-beat, two-star Counterflow run persisted as that result after reload. |

## Three-mission release candidate

I played `ce3b669` and the final three-mission `f72b20d268f91414e66fb6eca19eae85119e2f70` in Chrome. The latter showed completion at four, six and eight broadcasts for Two to Tango, Counterflow and Parallax. The narrow Chrome frame measured 375 CSS pixels with a scroll width of 375. Both opening controls were 172.5 × 74 CSS pixels and I completed the first mission in that frame. I exercised A/C broadcast controls, R restart, forecasts, failure, replay, next mission and local score persistence. No application-origin errors appeared in the surveyed console logs. Physical touch hardware, other engines and screen-reader software were outside this test.

From a clean `git archive` of `f72b20d` I ran `node --version`, `node --test`, `npm run coverage`, and `node scripts/build.mjs`. Node v24.22.3 passed 9 tests. `src/engine.mjs` and `src/levels.mjs` each measured 100% lines, branches and functions. That coverage scope excludes browser rendering and input. `cmp` confirmed the rebuilt HTML was byte-identical to its tracked copy, SHA-256 `eaf11819ac1fd4f493b57d7869878fb5dd500e7f9e8f4312a84470f52a017ac1`.

## Final release and solution-blind Crosstalk session

I played the new fourth mission on `cdb8646c724c04a3a32683188670444d16b5edde` after confirming its preview matched the archived build. I had no route examples or source context for Crosstalk and used the game's description, map and forecasts. Mixer was marked as a jam relay in the map and the Cyan card warned that two named packets would jam. My first Cyan broadcast spent a beat and kept Pip and Dot at their origins while Dash advanced to Gate. The live feedback named both packets and the spent beat. I used that hold to dock Dash early and reached the two other destinations through separate channel choices. The first completed run used eight broadcasts and earned two stars. I reproduced the opening jam in a 375 CSS-pixel frame. The Cyan card measured 172.5 × 93 CSS pixels, both jam warnings remained accessible, and the page had no horizontal overflow.

Crosstalk introduces a joint condition. The same broadcast might deliver a packet to Mixer or leave it in place depending on another packet's approach. I could use the jam to separate arrivals, which made the setback a tool and gave the final mission a distinct decision. The campaign has four short authored maps and stars provide the main reason to replay a solved map. My subjective scores for the final build were 7.5/10 for gameplay, 6.5/10 for originality, 8/10 for polish and 8/10 for technical execution. Applying the panel weighting gives 7.35/10. I would keep the build as a playable candidate for user feedback. The four-map scope remains its main limitation for sustained play.

I repeated the clean archive commands against `cdb8646`. All 12 tests passed on Node v24.22.3, including the newly added interference cases. The scoped line, branch and function figures remained 100% for `src/engine.mjs` and `src/levels.mjs`. `git diff --check 66e48b4..cdb8646` reported no whitespace problems. The 36,819-byte HTML was reproducible byte for byte and matched the reviewed preview with SHA-256 `82ba5eddc62aa6248cdfb775703c7c6f1fd8672d5c7464b5230e605fcaeb9127`. No application-origin error was captured in the surveyed release browser logs and no material functional defect remained in the exercised scenarios.
