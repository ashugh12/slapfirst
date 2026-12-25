# GitHub Pages

Push to `main` with GitHub Pages configured to use GitHub Actions. The included workflow builds a static copy and deploys it.

The published site uses Hits (https://hits.sh) to store a shared page-load counter. Each badge request increments the counter. Reloads and bots can count, so this is not a count of unique people. The badge contacts Hits when the published page loads. See https://hits.sh/privacy/ for the service’s privacy policy.

GitHub Pages cannot run `server.py`. On the published site, slap counts and the leaderboard are stored in each browser’s local storage. The local Python server retains shared SQLite counts. No database credentials or local vote data are included in the deployment.

Build locally with `node tools/build-pages.cjs`. The resulting `dist/` requires a static HTTP server and is ignored by Git.
