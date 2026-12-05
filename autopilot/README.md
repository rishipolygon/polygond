# Polygon Digital autopilot

The machine that researches, writes, charts and publishes Polygon Digital
without anyone pushing it. Read this first. Brand rules are in `BRAND.md`, the
editorial system in `EDITORIAL.md`, and the instructions each automated run
follows are in `routines/`.

## How it works

```
 06:00 weekdays          07:00 Tue + Fri            08:00 Sat + Sun
 daily-research          research-note              weekend social + weekly review
      |                        |                           |
      v                        v                           v
 web research  ->  src/posts/*.md  research/weekly/*.md
      |                        |                           |
      +----> research/signals.jsonl (idea bank) <----------+
      |
      +----> social/queue/*.json  --npm run ig-->  public/ig/<id>/NN.png
                                                        |
 npm run check (quality gate) -> git commit -> push to main
                                                        |
                              GitHub Actions: deploy site (polygond.com)
                                                        |
                              GitHub Actions: instagram.yml posts due specs
                              from https://polygond.com/ig/<id>/NN.png
```

Three layers, each replaceable:
1. **Brain:** Claude scheduled tasks. Each run reads `routines/_common.md` plus
   one routine file and does the research and writing.
2. **Factory:** plain Node scripts with no AI in them. Charts
   (`scripts/charts/svg.mjs`), Instagram slides (`scripts/ig/`), energy data
   (`scripts/fetch-energy.mjs`), the quality gate (`scripts/autopilot/check.mjs`).
3. **Distribution:** GitHub Actions. `deploy.yml` builds and ships the site on
   every push. `instagram.yml` posts whatever is due.

## Commands

| Command | What it does |
|---|---|
| `npm run chart -- spec.json` | Print `<figure>` blocks for a post from chart specs |
| `npm run ig` | Render every queued Instagram spec to PNG |
| `npm run ig:publish -- --dry-run` | Show what would be posted to Instagram now |
| `npm run ig:approve -- <id>` | Approve a held trend post, then commit and push |
| `npm run check` | The quality gate. Must pass before any commit |
| `npm run build` | Build the site |

## Controls (autopilot/config.json)

| Key | Values | Meaning |
|---|---|---|
| `paused` | `true` / `false` | `true` stops all publishing. Research still accumulates |
| `mode` | `local` | Pre-launch. Runs commit on the checked-out branch, nothing is pushed |
| | `review` | Each run opens a pull request. Merging it publishes |
| | `publish` | Each run pushes to `main`. Fully hands-off |

## Go-live checklist

The system is built, merged into the local `main` branch and held in `local`
mode. Nothing is public until these are done.

1. **Push the new site.** From this folder run `git push origin main`. That
   deploys the redesign to polygond.com in about a minute.
2. **Flip the mode.** Set `"mode": "publish"` (or `"review"` to approve each
   piece) in `autopilot/config.json`, commit and push. From then on every
   scheduled run publishes by itself.
3. **Connect Instagram** (one time, about 20 minutes, needs your logins):
   1. Make the Instagram account a Professional (Business or Creator) account.
   2. At developers.facebook.com create an app and add the Instagram product
      with the `instagram_content_publish` permission.
   3. Generate a long-lived access token and note the Instagram user id.
   4. In the GitHub repo: Settings, Secrets and variables, Actions. Add
      secrets `IG_USER_ID` and `IG_ACCESS_TOKEN`. If you used "Instagram
      Login" rather than Facebook Login, also add a variable
      `IG_GRAPH_HOST` = `graph.instagram.com`.
   5. Long-lived tokens last 60 days. Refresh before expiry, or the publish
      job fails loudly and posts simply wait in the queue.
   6. Set `instagram_handle` in `autopilot/config.json` to the real handle.
   Until the secrets exist, `instagram.yml` runs as a harmless dry run.
4. **Give the scheduled tasks permission to run unattended.** In the Claude
   desktop app open Scheduled, open each Polygon task, click Run now once and
   approve the tools it asks for. Those approvals stick for later runs.
5. **Optional: run with the laptop closed.** The tasks above run on this Mac
   while the Claude app is open. To run in the cloud instead, type `/schedule`
   in Claude Code and create three cloud tasks on `rishipolygon/polygond` with
   the same prompts (they are in `~/.claude/scheduled-tasks/polygon-*/SKILL.md`)
   and the same times, then disable the local ones.

## Where things live

```
autopilot/            brand, editorial rules, config, routine instructions
research/             signals.jsonl (idea bank), calendar.json, weekly/, runlog.md
src/posts/            research notes (published at /blog)
social/queue/         Instagram specs waiting for their publish_at
social/published.json ledger of what has been posted
social/examples/      reference specs for every slide type
public/ig/            rendered slides, served from polygond.com/ig/
```

## When something breaks

- **A run shipped nothing:** read the last lines of `research/runlog.md`. The
  gate records why it refused.
- **An Instagram post did not go out:** check the Actions tab, workflow
  "Publish to Instagram". Usual causes: expired token, or the images were not
  deployed yet (it retries on the next run).
- **A post is wrong:** delete or fix the file and push. For Instagram, delete
  the post in the app; the ledger stops it being posted twice.
