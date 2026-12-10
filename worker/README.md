# Likes worker

A Cloudflare Worker with a D1 (SQLite) database that stores the likes under posts. Readers like without logging in,
with a name or without one; a random id per browser (localStorage, with a cookie as fallback) makes one like per post.
The like button (`src/components/Likes.astro`) stays off while `LIKES_API` in `src/config.ts` is empty.

The Cloudflare free plan is plenty: 100,000 requests a day and 5 GB of D1 storage.

## One-time setup

1. Create a free account at <https://dash.cloudflare.com/sign-up>.
2. **Database**: *Storage & Databases → D1 → Create*, name `reisblog-likes`. Copy its *Database ID* into
   `database_id` in `worker/wrangler.toml`.
3. **API token**: *My Profile → API Tokens → Create Token*, template *Edit Cloudflare Workers*, and add the permission
   *Account → D1 → Edit*. Add as repository secrets in GitHub (*Settings → Secrets and variables → Actions*):
   - `CLOUDFLARE_API_TOKEN`: the token
   - `CLOUDFLARE_ACCOUNT_ID`: the *Account ID* from the right-hand column of *Workers & Pages*
   - `LIKES_ADMIN_KEY`: a long random password for the overview, e.g. from `openssl rand -hex 24`
4. Push to `main` (or run *Actions → Likes worker → Run workflow*). The workflow creates the tables and deploys the
   Worker to `https://reisblog-likes.<subdomain>.workers.dev`. The first time, Cloudflare asks you to pick a
   `workers.dev` subdomain under *Workers & Pages* if you have none yet.
5. Put that address in `LIKES_API` in `src/config.ts` and push again.

## Overview

`https://reisblog-likes.<subdomain>.workers.dev/admin?key=<LIKES_ADMIN_KEY>` lists every reader with the number of
posts they liked, and every like per post with a button to delete it. Bookmark it; keep the link to yourself.

## API

| Request | Body | Answer |
|---|---|---|
| `GET /likes?post=<id>&visitor=<uuid>` | | `{ liked, names, anonymous }`, the visitor's own like counted in `liked` only |
| `POST /likes` | `{ post, visitor, name? }` | the same; liking again updates the name |
| `DELETE /likes?post=<id>&visitor=<uuid>` | | the same |
| `POST /name` | `{ visitor, name? }` | `{ ok }`; renames all likes of that browser |

`post` is the post's file name without `.md`. Writes are only accepted from `ALLOWED_ORIGINS` (`wrangler.toml`) and
limited to 60 per IP address per 10 minutes; IP addresses are only stored hashed, with a salt that changes daily.

## Development

`npm run validate` also runs `worker/src/index.test.ts`, against Node's built-in SQLite with the real migrations.
A schema change is a new file in `worker/migrations/`; the workflow applies it on deploy.
