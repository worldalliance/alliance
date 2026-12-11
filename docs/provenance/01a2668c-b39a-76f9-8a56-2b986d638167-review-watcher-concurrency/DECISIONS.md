# Decisions

- **"Queue size" means how many reviews run at once.** The queue itself has no size limit, and PRs waiting there was what prompted the request.
- **A paused or waiting PR still gives up its place,** as before. Only a review with a running agent takes one of the 3 places.
- **The watcher's load on the mini at 3 reviews wasn't measured before this change.** The mini has 10 cores and 24 GB of memory and was nearly idle with no review running. The earlier decision to run one at a time cites machine overload making tests fail. If reviews start failing on timeouts, lower `MAX_RUNNING_AGENTS`.
