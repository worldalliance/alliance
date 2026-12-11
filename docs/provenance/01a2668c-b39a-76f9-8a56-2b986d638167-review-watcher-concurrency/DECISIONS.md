# Decisions

- **"Queue size" means how many reviews run at once.** The queue itself has no size limit, and PRs waiting there was what prompted the request.
- **A paused or waiting PR still gives up its place,** as before. Only a review with a running agent takes one of the 3 places.
- **The watcher's load on the mini at 3 reviews wasn't measured before this change.** The mini has 10 cores and 24 GB of memory and was nearly idle with no review running. The earlier decision to run one at a time cites machine overload making tests fail. If reviews start failing on timeouts, lower `MAX_RUNNING_AGENTS`.
- **Shutdown stops the agents, then waits for the pass in progress.** With several reviews running, a pass can be halfway through one review's result while another agent is still stopping. Waiting lets it finish saving what it pushed or asked. A review whose agent left no result is skipped, so `recover()` restarts it, and no new pass or agent starts once stopping.
- **The watcher's fetches leave `origin/*` alone (`--refmap=`),** so they can't lose a ref-lock race to an agent's fetch and end a review. The agents' own fetches retry on `cannot lock ref` instead, since the loop reads its base from `origin/main` and isolating them would change how it finds it.
- **`watcher.ts` keeps a size waiver at 550 lines rather than splitting.** A read-only Codex subagent proposed moving out the ending code, but each half would still need the other, since every method advances the same runs and shares the running agents.
