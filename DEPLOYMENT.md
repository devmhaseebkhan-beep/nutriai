# Deployment

## Vercel quick start

1. Push the repo to GitHub.
2. Import the project in [Vercel](https://vercel.com/new).
3. Set the environment variables below in the Vercel project settings.
4. Deploy.

`vercel.json` already wires three Vercel Cron jobs (free hobby tier allows daily; Pro is required for hourly). Cron entries:

| Schedule (UTC) | Path | Purpose |
|----------------|------|---------|
| `0 * * * *` (hourly) | `/api/notifications/cron` | Meal / water / target / weekly reminders |
| `0 3 * * *` (08:00 PKT) | `/api/whatsapp/cron?kind=morning` | Morning WhatsApp ping |
| `0 14 * * *` (19:00 PKT) | `/api/whatsapp/cron?kind=evening` | Evening WhatsApp ping |

## Environment variables (Vercel dashboard)

| Variable | Required | Example | Notes |
|----------|----------|---------|-------|
| `USE_FAKE_DB` | yes | `false` (Vercel) / `true` (local) | Vercel must use Supabase since the fake JSON DB isn't writable |
| `NEXT_PUBLIC_SUPABASE_URL` | when `USE_FAKE_DB=false` | `https://xxx.supabase.co` | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | when `USE_FAKE_DB=false` | `sb_publishable_...` | |
| `SUPABASE_SERVICE_ROLE_KEY` | when `USE_FAKE_DB=false` | `sb_secret_...` | Required for cron & WhatsApp routes |
| `FAKE_DB_SESSION_SECRET` | yes | random 32+ chars | Used for `nutriai_session` JWT |
| `GEMINI_API_KEY` | recommended | `AIza...` | Without it, food parse + coach fall back to local rules |
| `NEXT_PUBLIC_APP_URL` | yes | `https://your-domain.com` | Used in metadata, OG, sitemap |
| `WHATSAPP_ACCESS_TOKEN` | optional | Meta token | Mocks to console if missing |
| `WHATSAPP_PHONE_NUMBER_ID` | optional | Meta phone id | |
| `WHATSAPP_VERIFY_TOKEN` | optional | random string | Must match Meta webhook config |
| `WHATSAPP_APP_SECRET` | optional | Meta app secret | Enables HMAC signature check |
| `WHATSAPP_GRAPH_VERSION` | optional | `v21.0` | Defaults to v21.0 |
| `CRON_SECRET` | recommended | random string | Required to authorize cron POSTs |

## Post-deploy checklist

- Open `https://<your-domain>/manifest.webmanifest` — confirm 200.
- Open `https://<your-domain>/sitemap.xml` — should list public routes.
- Chrome DevTools → Application → Manifest → installable.
- Run Lighthouse in mobile mode; aim for ≥90 perf / 100 accessibility.
- Verify Vercel Cron logs after first run.
- Test bottom-nav on a real device at 375px width.

## Image notes

Add the following PNG assets in `/public` for full PWA polish (the SVG icon is already shipped):

- `icon-192.png` — 192×192 maskable icon
- `icon-512.png` — 512×512 maskable icon
- `apple-touch-icon.png` — 180×180 for iOS
- `og.png` — 1200×630 social share

Until those exist the manifest still resolves via `/icon.svg`.
