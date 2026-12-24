# Maintainer release checklist

## Review

1. Read the full diff before starting checks on a new contributor’s branch. Inspect package scripts, workflows, name handling, new assets, deployment routes and server changes.
2. Require **Courtyard tests** and a fresh code-owner review against the current base. Recheck both touch and desktop play when controls change. GitHub prevents approving your own PR. Use an independent trusted reviewer for maintainer-authored work and keep protections in place.
3. Merge the approved PR on GitHub. Public PR checks run with read-only repository permissions and no deployment credentials.

## Production

The public name is **Backyard**. Keep the existing GitHub URL, browser storage keys, SQLite namespace and Worker identifiers stable so returning players keep their scores. The production Worker is `courtyard-mazin`. Keep the production branch set to `main`. The build runs tests and bundles the static site before Wrangler deploys. Do not connect fork builds to production data or give contributors production secrets.

After deployment verify HTTPS on both the apex and www, check `/count` and join from two browsers. Confirm shared scores, voluntary nicknames and numbered fallback. Use local Wrangler for automated scoring checks. On production, delete any test entry through the leaderboard before leaving. Never log WebSocket contents or include browser storage in a report. The LinkedIn forwarding rule must remain off.

## Recovery

If a release fails to build, inspect the failed build before retrying. For a live regression, pause automatic deployment if necessary, restore a compatible known-good version in Cloudflare and submit a reviewed revert PR. Durable Object class migrations can prevent rollback. Review the migration plan and recovery path before merging any such change. Never share Cloudflare tokens, browser sessions or local `.dev.vars` files.
