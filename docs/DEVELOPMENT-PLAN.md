# Packet Relay development plan

1. Commit product rules, constraints and acceptance criteria before implementing production code.
2. Define a pure state engine and authored level graph data. Test adjacency, editing, oversubscription, completion and a distinct change in difficulty between stages. Add a fixture solution for each level.
3. Build the map and the dispatch panel from the same engine state. Make station and action controls reachable by keyboard. Communicate route ownership with dispatch IDs, color and station text.
4. Polish feedback, onboarding, mobile and reduced-motion layout. Produce a single-file offline build with a repeatable Node command and no install step.
5. Run tests, regenerate coverage and validate build output. Freeze a Git revision for a separate AI reviewer to play and review. Record findings and re-verify any fixes.
