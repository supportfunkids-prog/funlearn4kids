# FunKids release checks

The public site builds with sh phase2/guest.sh on phase-2 and publishes only dist. No database or credentials are needed. Do not bind the staging D1 database to the public site. All age pathways are activity filters. No date of birth or real name is requested. Speech uses the device speech service for lesson content only. Hosting providers may process network metadata.

Staging builds with sh phase2/staging.sh on phase-2. Run node phase2/auth-test.mjs from the repository root with Node 24 in a scratch checkout. It writes mock.mjs and simulates WebAuthn with in-memory SQLite. The Pages builds exercise simulated UI actions with jsdom. Keep real learner data disabled. Confirm two physical devices with separately authorized test accounts, a real passkey, revocation, expired grants, deletion and recovery before a family release. Review consent, backups, retention, privacy notice, rate limits, accessibility, dependency updates and incident response with the owner before allowing real children’s profiles. Profile expiry is checked at access, physical cleanup requires a family visit.

The staging counter counts top-level home requests, including reloads. No visitor IDs. In the staging D1 console run SELECT day, views FROM daily_views ORDER BY day DESC LIMIT 30. Old totals are removed on the next counted request. The public guest build has no tracking script. Use hosting request totals separately.

For a new domain select the guest Pages project, add the approved domain under Custom domains, complete DNS validation, and check HTTPS, headers and the guest-only build. Keep parent passkeys scoped to the existing staging origin. Never redirect existing production routes. For rollback use the last known successful deployment in that same project.
