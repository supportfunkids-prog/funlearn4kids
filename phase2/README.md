# Phase 2 rollout
The phase-2 branch is isolated from production. Local profiles and maths prioritization are implemented in the prototype. The SQL schema is a proposal, not a deployed database.

## Cloud architecture
Cloudflare Pages or Workers static assets + same-origin Worker API + D1. Use a managed OIDC identity provider for adult accounts; validate issuer, audience, signature, expiration and nonce/state with a maintained library. Use secure HttpOnly SameSite cookies, CSRF protection for mutations, rate limiting, and server-side authorization for every learner and event. Never accept a parent identifier from the client as authorization. No child email, exact birthdate, advertising identifiers or third-party tracking. Use pseudonymous learner labels. Implement account export and deletion, retention policy, privacy notice and parental consent flow before collecting cloud data.

## Synchronization contract (planned)
GET /api/learners; POST /api/learners; DELETE /api/learners/:id; GET /api/learners/:id/progress; POST /api/learners/:id/events. Use unique client-generated event IDs for idempotent retry; aggregate server-side; never overwrite another device's progress with a stale snapshot. Validate allowed skills and payload sizes. Local data migration must be explicitly approved by the parent.

## Analytics
Prefer aggregate page traffic without child IDs or advertising cookies. Review privacy notice and applicable Dutch/EU child privacy requirements before public rollout.

## Release gates
Authentication and cross-account isolation tests, sync retry/conflict tests, deletion/export tests, touch and keyboard tests, accessibility checks, offline update tests, and review of privacy practices. Deploy staging before switching production. Custom domain requires owner choice and DNS authorization. No paid services should be provisioned without approval.
