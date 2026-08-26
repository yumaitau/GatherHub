# Environment variables

Single reference for every variable GatherHub reads, where it is read, and how
to obtain it. Copy `web/.env.example` to `web/.env.local` and fill in the
client-exposed values; Convex-side variables live in the Convex deployment
environment, not the local `.env` file.

> Never commit real secrets. `.env.local` is gitignored.

## Web (`web/.env.local`)

Vite only exposes variables prefixed with `VITE_` to the browser bundle.

| Variable                      | Required | Used by                              | How to obtain |
| ----------------------------- | -------- | ------------------------------------ | ------------- |
| `VITE_CONVEX_URL`             | yes      | `web/src/main.tsx` (Convex client)   | Output of `npx convex dev` or the Convex dashboard Settings Deployment. |
| `VITE_CLERK_PUBLISHABLE_KEY`  | yes      | `web/src/main.tsx` (Clerk provider)  | Clerk dashboard API keys Publishable key. |
| `VITE_PUBLIC_APP_URL`         | yes      | QR code generator (`/a/:tagId` URLs) | The public URL that hosts the web app. Use `http://localhost:5173` locally. |
| `VITE_GOOGLE_MAPS_API_KEY`    | no       | Location/address inputs              | Google Cloud Maps Platform key. Enable Maps JavaScript API and Places API (New). |

The web app also accepts `VITE_GOOGLE_MAPS_KEY` as a local fallback alias, but
Cloudflare Pages should use the canonical `VITE_GOOGLE_MAPS_API_KEY` name.

## Convex deployment environment

Set via `npx convex env set NAME value` or the Convex dashboard Settings.
These are **not** read from `.env.local`.

| Variable                          | Required | Used by | How to obtain |
| --------------------------------- | -------- | ------- | ------------- |
| `CLERK_JWT_ISSUER_DOMAIN`         | yes      | `convex/auth.config.ts` | Clerk JWT template issuer URL. |
| `CLERK_SECRET_KEY`                | yes      | `convex/invitations.ts`, sync actions | Clerk dashboard API keys. |
| `PUBLIC_APP_URL`                  | yes      | Clerk invitation redirect URL | Public URL of the web app. |
| `CLERK_WEBHOOK_SECRET`            | no       | `convex/http.ts` | Clerk webhook signing secret. |
| `TASK_REMINDER_EMAIL_WEBHOOK_URL` | no       | `convex/taskReminderEmailSender.ts` | HTTPS webhook for overdue task reminders. |
| `TASK_REMINDER_WEBHOOK_URL`       | no       | `convex/taskReminderEmailSender.ts` | Alias for `TASK_REMINDER_EMAIL_WEBHOOK_URL`. |
| `TASK_REMINDER_WEBHOOK_TOKEN`     | no       | `convex/taskReminderEmailSender.ts` | Optional bearer token for the reminder webhook. |
| `PAPERBOY_URL`                    | no       | `convex/taskReminderEmailSender.ts`, `convex/postNotifications.ts` | Paperboy origin, no trailing slash. |
| `PAPERBOY_API_KEY`                | no       | `convex/taskReminderEmailSender.ts`, `convex/postNotifications.ts` | Paperboy API key. Required with `PAPERBOY_URL`. |
| `TASK_REMINDER_FROM_EMAIL`        | no       | `convex/taskReminderEmailSender.ts` | Required with Paperboy for task reminders. Must be a verified Paperboy sending identity. |
| `RESEND_FROM_EMAIL`               | no       | `convex/taskReminderEmailSender.ts` | Backwards-compatible alias for `TASK_REMINDER_FROM_EMAIL`. |
| `COMMUNITY_POST_FROM_EMAIL`       | no       | `convex/postNotifications.ts` | Optional sender override for new-post emails. |
| `UNSUBSCRIBE_SECRET`              | no       | `convex/http.ts`, `convex/postNotifications.ts` | HMAC for unsubscribe links. Falls back to `PAPERBOY_API_KEY`. |

The Clerk JWT template must be named **`convex`**. GatherHub does **not** use Clerk
Organizations, so no `org_*` claims are required. Invitation org/role metadata
is read from Clerk server-side using `CLERK_SECRET_KEY`, not trusted from the
browser. See `docs/security-model.md`.

## iOS (`ios/`)

The iOS scaffold reads public client configuration from
`ios/GatherHub/Config/Secrets.swift`.

| Key                       | Source |
| ------------------------- | ------ |
| `clerkPublishableKey`     | Same Clerk publishable key as the web app. |
| `convexDeploymentURL`     | Same Convex deployment URL as the web app. |
| `GOOGLE_MAPS_API_KEY`     | Separate iOS-restricted Google Maps Platform key. |

## Sanity check

After populating envs:

- `npm run dev` should start the web app without the configuration needed
  screen rendered by `web/src/main.tsx`.
- `npx convex env list` should show `CLERK_JWT_ISSUER_DOMAIN`,
  `CLERK_SECRET_KEY`, and `PUBLIC_APP_URL` for the active deployment.
- If task reminders should email assignees, set `PAPERBOY_URL` plus
  `PAPERBOY_API_KEY` plus `TASK_REMINDER_FROM_EMAIL`, or set
  `TASK_REMINDER_EMAIL_WEBHOOK_URL` to a custom email service webhook. Without
  one of those, overdue reminders are queued in Convex but not delivered.
