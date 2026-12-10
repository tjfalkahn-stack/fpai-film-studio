# Happy Wan in Film Studio

The owner-only Create Video route submits to the official Higgsfield Happy Wan
reference-to-video API. It can select ordered stills and an optional MP3 (up
to 45 seconds); it does not send MP4s or bill input-video time. Use the
duration and resolution controls and review the server quote before creating
a video. At the published 1080p rate a 45-second render quotes $9.00. Do
not retry an uncertain render without checking provider history.

The browser-local Film Engine Sources library is unchanged. Its public Generate tab does not link to any sign-in. The separate operator screen submits jobs privately. Select
local reference files in Create Video; the browser-local library does not
automatically upload its contents. Results are associated with the selected
project and displayed under Your videos.

## Release and verification

- Happy Wan is **off by default**. Enable `HIGGSFIELD_HAPPY_WAN_ENABLED=true`
  on the video adapter only when access and provider credentials are verified.
- Keep the existing Studio access application and both Worker control tokens.
  The frontend validates the existing Cloudflare Access JWT and sets an
  internal marker. Clients cannot set that marker through the frontend.
  The adapter uses its existing bearer authentication and requires the marker
  for Happy Wan quotes, submission, job reads, and downloads. The public site
  and other Studio routes are unchanged.
- Keep `HF_CREDENTIALS` only in the video adapter secret store. Confirm the
  provider connection using the Studio's no-video-charge probe before
  enabling paid jobs. Do not place a credential in browser storage or chat.
- Verify a signed-in owner can see and quote Happy Wan, and a signed-out caller
  cannot quote, submit, list or read Happy Wan jobs. Check output URL
  visibility without performing a paid render. A paid smoke test requires
  a separately approved scope unless it is one of the authorized deliveries.
- Current limitations: still references and one MP3; no motion-reference
  video, automatic Sources import, or paid retries. The existing request-size
  limit applies in addition to the per-file and model reference limits.

## Production owner entry

Operators use the separate /happy-wan/create path. It is not linked from the public Studio. Only the /happy-wan/ prefix is protected; the rest of Film Studio and its local Sources remain public and unchanged. The operator
page uses protected routes for quotes, submission, status, and downloads.
The Worker verifies the dedicated application's audience, in addition to
Cloudflare's edge check; the public routes never grant Happy Wan access.
