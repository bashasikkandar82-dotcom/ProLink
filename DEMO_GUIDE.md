# ProLink demonstration guide

Use this order to show the complete application in about 10–12 minutes. The app is a no-login demo: it always opens as **Alex Morgan** (`alex@example.com`, id `1`). Start the backend and frontend with `npm run dev`, then open <http://localhost:5173>.

> All seeded avatars, covers, logos and post images are local SVGs. No external image host is required. Demo analytics estimates are explicitly labelled in the UI.

## 1. Home feed — identity and social graph

1. Open `/`.
2. Point out the fixed ProLink viewer in the left sidebar and the local avatar/cover.
3. Scroll the feed: show text-only and illustrated posts, local company logos in job cards on the right, and reaction/comment counts.
4. Click **Like** on a post, then click again to remove the reaction. The count and highlight update immediately.
5. Open **Comment**, add a short comment, then delete it with the **Delete** link.
6. Use **Repost** and **Send** to show share handling and notifications.
7. Save a post with the bookmark action, then open `/saved` to confirm it appears there.

## 2. Profile and premium insights — `/profile/me`

1. Open `/profile/me`.
2. **Analytics panel:** distinguish the **Live totals** badge from the clearly labelled estimate text under the charts.
3. Toggle **Weekly engagement** and **Follower growth**; hover or tap points to inspect values.
4. Show **Your top posts** and the note that impressions are estimated from real reactions/comments.
5. **Profile strength:** explain that the percentage comes from actual profile fields. Click a missing-section hint (for example **Add skills**) and show that it opens the existing add dialog rather than a dead button.
6. Add or remove a skill, save, and point out that the strength score and analytics refresh together.
7. Endorse a skill from another demo user (optional; restore afterwards) and show the **Most endorsed skills** list.
8. Try **Edit profile**, avatar upload and cover upload. Uploads persist through the backend; without Vercel Blob they are stored as data URLs.

## 3. Jobs and application tracker — `/jobs`

1. Search by title or skill, then filter by job type, workplace, experience level and saved/applied/posted-by-me tabs.
2. Open a job detail card and show the local company logo and company-profile link.
3. Click **Save job**, then confirm the saved filter shows it.
4. Click **Easy Apply**, submit the optional cover letter, and show the application appear in **Application tracker** with title, company, location, applied date and `Applied` status.
5. Change the status dropdown to `Under Review`, `Shortlisted`, `Interview`, `Rejected` or `Withdrawn`. Refresh the page to show the status persisted in the database.
6. Click **Withdraw** to remove the application from the tracker.
7. Open **Post a job** to show job creation, then navigate to `/companies/1` to demonstrate the company overview, local cover/logo, follow button and related jobs/people.

## 4. Network and smart recommendations — `/network`

1. Open the **Grow** tab. Each card is scored from real profile data; read the short “why recommended” line (mutual connections, shared skills, similar industry or interests).
2. Use **Refresh** to re-score from the current database.
3. Search within suggestions by name, headline, location or reason.
4. Click **Follow** and **Connect**. The connection moves to the **Sent** tab; **Withdraw** returns it to suggestions after re-scoring.
5. Open **Invitations** to accept/ignore a pending request, then **Connections** to message or remove a connection.
6. Emphasize that results are deterministic and zero-score candidates are excluded—there is no random recommendation list.

## 5. Messaging and presence — `/messaging`

1. Show the three seeded conversations and unread indicators.
2. Open a thread and send a message. A notification is generated for the recipient.
3. Open a profile or network card and use **Message** to show conversation creation from another surface.
4. Presence dots come from the Socket.IO connection established by the backend.

## 6. Notifications — `/notifications`

1. Filter by **All**, **Unread**, **Reactions**, **Comments**, **Network** and **Messages**.
2. Mark one notification read, then use **Mark all as read**.
3. Connect the notifications back to the actions performed in steps 1–5.

## 7. Search — `/search?q=design`

1. Show grouped results across **People**, **Posts**, **Jobs** and **Companies**.
2. Change the query to `react`, `remote` or `stripe` to demonstrate cross-entity matching.
3. Open a person result to confirm profile avatars are local.

## 8. Persistence check

1. Note the current user/profile/application state.
2. Stop the backend (`Ctrl+C`) and run `npm run server` again.
3. Reopen the app and confirm users, posts, jobs, profile skills and any retained application statuses are unchanged.
4. Local data lives in `server/data/pglite/`; it is not reset on restart. The seed only tops up missing demo records.

## Restore a clean demo

If a walkthrough changes visible state, restore it before the next run:

- Withdraw any test application in `/jobs`.
- Delete test posts, comments, skills, certifications or projects through their existing UI controls.
- Withdraw/remove test connection requests in `/network`.
- Save/unsave posts and jobs to return the saved views to the desired state.
- Use a fresh copy of `server/data/pglite/` if an exact byte-for-byte reset is required. The seed is additive and will not overwrite mutated rows.

## Troubleshooting

- If a page shows a server error, check `GET /api/health`.
- If lists look empty immediately after navigation, wait for the loading state to finish; API responses are served with `Cache-Control: no-store` so repeat loads fetch fresh data.
- External logo/avatar DNS errors should not appear; if they do, confirm the backend was restarted after the asset migration and that `public/assets/` exists.
