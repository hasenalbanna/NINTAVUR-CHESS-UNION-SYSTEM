# Anti-Gravity prompt: install the tournament module

Copy everything below the line into Anti-Gravity. Before you paste it, add the whole `ncu-tournament-module` folder to the project (drag the folder in, or copy it next to the project) so Anti-Gravity can see the files.

---

I have a ready-made tournament hosting module in the folder `ncu-tournament-module/`. It already contains the code. Your job is to install it into this project and wire it in without changing how anything else works. Follow `AGENTS.md` and everything in `.agents/rules/` (including the emoji rule). Do not rewrite the module files unless something fails to build; if you must change one, tell me exactly what and why.

## 1. Copy the files (keep the same paths)
- `SYSTEM/src/utils/tournamentEngine.js`
- `SYSTEM/src/components/tournaments/` (5 files: tournamentApi.js, tournamentParts.js, TournamentHostingView.js, PublicLiveTournamentView.js, tournament-hosting.css)
- `SYSTEM/cloudflare-api/src/tournaments.js`
- `SYSTEM/cloudflare-api/tournaments_schema.sql`

## 2. Database
- Append the contents of `tournaments_schema.sql` to `SYSTEM/cloudflare-api/schema.sql` so the schema stays in one place.
- Tell me the exact command to run it on the remote D1 database (I will run it myself). Do not run anything against the remote database.
- Add the four new tables (tn_tournaments, tn_players, tn_games, tn_ratings) to the daily backup snapshot in `runSnapshot` and to the restore logic, following the same pattern used for `records`, so they are included in backups. If this needs new backup_* tables, add them idempotently.

## 3. Worker wiring (`SYSTEM/cloudflare-api/src/index.js`)
- Import `handlePublicTournamentRoutes` and `handleTournamentRoutes` from `./tournaments.js`.
- Public hook: call `handlePublicTournamentRoutes(ctx)` next to the existing `/api/public/explore` route, BEFORE the geo-fence, so viewers outside Sri Lanka can watch live results. These routes are GET only and read only.
- Admin hook: call `handleTournamentRoutes(ctx)` after the normal auth and rate-limit checks, in the same place as other authenticated routes.
- Build `ctx` as `{ request, env, path, method, json, headers, getAuthUser }` where `json` is the Worker's existing JSON response helper (same argument order: data, status, headers), `headers` is the existing security headers object, and `getAuthUser` is an async function returning the signed-in user (use the existing `requireAuth` logic; it must return null instead of throwing if not signed in). If the real helper signatures differ from what `tournaments.js` assumes, adapt the ctx in index.js, not the module.
- Make sure the public tournament responses keep their `Cache-Control: public, max-age=5` header and are not overwritten by the global `no-store`.
- Confirm that `tournaments.js` can import `../../src/utils/tournamentEngine.js` when wrangler bundles the Worker. If not, copy that one file into `SYSTEM/cloudflare-api/src/` and fix the import.

## 4. Frontend wiring
- Admin page: add a page id `tournament_hosting` ("Tournament Hosting") to `VALID_TABS`, `getViewMod`, `switchTab`, the sidebar, and `ALL_SYSTEM_PAGES` in permissions.js. Allowed roles: admin, manager, branch_admin. It renders with `renderTournamentHostingView(container, { getStudents: () => <the array of student records from the customers collection, each with id, name, studentNo, branchName, gender, dob, fideId, rating> })`. Check the real field names in the store and adapt the `getStudents` function, not the module.
- Public page: add a public route `#/live` that works WITHOUT login, the same way `#/public_explore` does. It reads `t` from the hash (`#/live?t=<id>`) and calls `renderPublicLiveTournamentView(container, { tournamentId })`. Keep the returned cleanup function and call it when the user leaves the page, so the 10-second refresh stops.
- Add a link to the live page from the Public Explorer page.
- Import the module CSS only inside the new view files (already done). Make sure the page looks right in light and dark mode using the existing tokens.

## 5. Check and report
- Run `npm run build` in `SYSTEM/` and fix any error caused by the module.
- Then reply with: (a) the list of files you changed or added, (b) the exact command I must run for the database, (c) how I open the admin page and the public page, (d) anything you changed inside the module and why, (e) any problem or risk you noticed.
