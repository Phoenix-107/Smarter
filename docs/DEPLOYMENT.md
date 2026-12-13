# Deployment

Steps taken to deploy Bango Bie, and the issues hit along the way. Last updated 12 Dec 2026.

## Summary

| Component | Platform | Location | Status |
|---|---|---|---|
| API (`api/`) | Fly.io, 1 machine, region `fra` | `https://smata-ancient-silence-7864.fly.dev` | Deployed and reachable |
| Database | Neon PostgreSQL (pooled connection, `us-east-2`) | Neon project | In use by the API |
| LLM | Google Gemini, OpenAI-compatible endpoint | Configured via `LLM_*` secrets | Configured; code defaults still point at OpenAI |
| Client (`client/`) | EAS Build, Android APK | Expo project `titanweb/bango-bie`, package `com.bangobie.app` | First APK built and installed; second build failing (see Open issues) |

---

## API (`api/`)

### Steps taken

1. **Database.** Created a Neon PostgreSQL project and created the tables locally with `npx prisma db push`, then seeded with `npm run prisma:seed`.
2. **Container.** Added `api/Dockerfile` (`node:22-slim`, installs `openssl`, `npm ci`, `prisma generate`, `npm run build`) and `api/.dockerignore` (`node_modules`, `dist`, `.env`).
3. **Fly app.** From `api/`:
   ```bash
   fly launch --no-deploy
   ```
   `fly.toml` settings: `internal_port = 3000`, `auto_stop_machines = "off"`, `min_machines_running = 1`, `primary_region = "fra"`.
4. **Secrets.**
   ```bash
   fly secrets set DATABASE_URL="..." JWT_SECRET="$(openssl rand -hex 32)" \
     LLM_API_KEY="..." LLM_API_URL="https://generativelanguage.googleapis.com/v1beta/openai/chat/completions" \
     LLM_MODEL="..."
   ```
5. **Deploy.**
   ```bash
   cd api
   fly deploy --ha=false
   ```
6. **Verify.**
   ```bash
   fly status
   fly logs
   curl https://smata-ancient-silence-7864.fly.dev/api/health
   ```

### Issues resolved

| # | Symptom | Cause | Fix |
|---|---|---|---|
| 1 | `Region jnb is deprecated and cannot have new resources provisioned` | `primary_region` was set to Johannesburg | Set `primary_region = "fra"` in `fly.toml` and redeployed |
| 2 | Deploy created two machines | Fly's default high-availability setting | Deploy with `fly deploy --ha=false` |
| 3 | `the config for your app is missing an app name` | Command was run from the repo root, where there is no `fly.toml` | Run Fly commands from `api/`, or pass `-a <app> -c api/fly.toml` |
| 4 | Machine `stopped`, `curl` returned nothing; Fly warned the app was not listening on `0.0.0.0:3000` | Start command `npx prisma migrate deploy && node dist/main.js` failed with `P3005` (tables existed from `db push`, but `prisma/migrations` did not), so Node never started. The "not listening" warning was a symptom | Changed the Dockerfile start command to `CMD ["node", "dist/main.js"]` and redeployed. API then came up |
| 5 | `Could not resolve host` and `DNS verification failed ... 8.8.8.8:53: i/o timeout` in WSL | WSL's DNS resolver, not the app | Tested from Windows PowerShell with `curl.exe`; optional WSL fix: `echo "nameserver 1.1.1.1" \| sudo tee /etc/resolv.conf` |
| 6 | `npx` offered to install `prisma@8.0.0-rc.43` | `npx prisma db push` was run from the repo root, outside the Prisma project | Cancelled. Run Prisma commands only inside `api/` (project uses Prisma 6.19) |
| 7 | Local `POST /auth/register` returned `Cannot read properties of undefined (reading 'register')` | `npm run dev` runs under `tsx`, which does not emit decorator metadata, so Nest injected no services | Run the compiled app: `npm run build && npm start`. Long term: switch the `dev` script to `nest start --watch` |

### Follow-ups still to do

- **Baseline Prisma migrations** so `migrate deploy` can be used at startup again:
  ```bash
  mkdir -p prisma/migrations/0_init
  npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
  printf 'provider = "postgresql"\n' > prisma/migrations/migration_lock.toml
  DATABASE_URL="<neon url>" npx prisma migrate resolve --applied 0_init
  ```
  Then restore `CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]`, commit `prisma/migrations/`, and redeploy.
- **Gemini defaults in code.** Update the fallback URL and model in `ai-client.service.ts` and `ai-service/app/main.py`. Until then, all three `LLM_*` secrets must be set explicitly.
- **Latency.** Neon is in `us-east-2` and the Fly machine is in `fra`, so every query crosses the Atlantic. Move the database or the app to the same region.
- **Set `BANGO_BIE_AUTO_SEED=false`** once the database is seeded, and gate or remove `POST /auth/demo` for production.
- Add rate limiting (`@nestjs/throttler`) and a per-user chat cap before sharing the app publicly (Gemini's free tier has small daily quotas).

### Redeploy

```bash
cd api
fly deploy --ha=false
fly status && fly logs
```

---

## Client (`client/`)

### Steps taken

1. **Dependencies.**
   ```powershell
   cd client
   npm install
   npx expo install --fix
   npx expo-doctor@latest
   ```
2. **`eas.json`.** Profiles `preview` (APK, `distribution: internal`, `environment: preview`) and `production` (`autoIncrement`, `environment: production`). Add `"cli": { "appVersionSource": "remote" }` at the top.
3. **EAS project.** Logged in with `eas login` and linked the project (`titanweb/bango-bie`). The `projectId` was written to `app.json`.
4. **API address.** Stored in EAS, separate flags, no `=`:
   ```powershell
   eas env:create --name EXPO_PUBLIC_API_URL --value "https://smata-ancient-silence-7864.fly.dev" --environment preview --visibility plaintext
   eas env:list --environment preview
   ```
5. **Build.**
   ```powershell
   cd client
   eas build -p android --profile preview
   ```
   Keystore: generated and managed by EAS. First build succeeded (build `57e1b78f-bb32-487a-9545-fe6866b998c0`).
6. **Install.** Opened the build link on the phone, downloaded the `.apk`, allowed "Install unknown apps", installed. Answered `n` to the emulator prompt.

### Issues resolved

| # | Symptom | Cause | Fix |
|---|---|---|---|
| 1 | QR code or `exp://` URL does not open the app in Expo Go | The URL only works inside Expo Go, and `package.json` used `"latest"` for every dependency, so the project SDK may not match the installed Expo Go | Install the Expo Go build that matches `npm ls expo` (expo.dev/go), pin versions, `npx expo start -c`; use `--tunnel` if Wi-Fi blocks device traffic. Moved to APK builds for testing |
| 2 | `npx expo install expo-updates`: `Project root directory not found` | Command run outside the folder containing `package.json` | Run it from `client/`. `expo-updates` is optional for a first APK |
| 3 | `eas.json` had `"env": { "EXPO_PUBLIC_API_URL" }` | Key without a value is invalid JSON; `eas.json` cannot read shell variables | Removed the `env` block, used `"environment"` per profile and stored the value with `eas env:create` |
| 4 | `Names may contain only letters, numbers, and underscores` | `--name EXPO_PUBLIC_API_URL=https://...` (an `=` after `--name`) made the whole string the name | Pass `--name` and `--value` as separate flags |
| 5 | Wrong API value entered (`https://fly.io/apps/...`) | That is the Fly dashboard page, not the API | Use `https://<app>.fly.dev`, with no `/api` and no trailing slash |
| 6 | `package.json is outside of the current git repository ... build command failed` | `eas build` run from the repo root | Run `eas build` from `client/` |
| 7 | Installed app shows the Expo default icon | No `icon` or `adaptiveIcon` in `app.json` | Add 1024x1024 PNGs and reference them (needs a new build); cosmetic only |

### Open issues

| Issue | Detail | Next step |
|---|---|---|
| Second build fails: `Unknown error. See logs of the Prebuild build phase` | Build `59af88e6-2d80-46ca-8abe-7c6ec25daedd`. Appears after the `app.json` icon / `versionCode` edits; cloud log gives no detail | Run `npx expo prebuild --platform android --no-install --clean` locally and read the first error. Check that `icon.png` and `adaptive-icon.png` exist and are real 1024x1024 PNGs, run `npx expo-doctor@latest`, then delete the generated `android/` folder. If icons are not ready, remove the `icon` and `adaptiveIcon` entries and rebuild |
| Warning: `cli.appVersionSource` is not set | Not yet added to `eas.json` | Add `"cli": { "appVersionSource": "remote" }` |

### Rebuild

```powershell
cd client
eas env:list --environment preview
eas build -p android --profile preview
```

The API address is baked in at build time, so changing it requires a new build. API-only changes need only `fly deploy`.

### Play Store (not started)

```powershell
eas build -p android --profile production    # .aab
eas submit -p android --profile production
```

Needs a Play Console account, a hosted privacy policy URL, and the health-app and data-safety declarations. Set the `production` EAS environment variable first:

```powershell
eas env:create --name EXPO_PUBLIC_API_URL --value "https://smata-ancient-silence-7864.fly.dev" --environment production --visibility plaintext
```

---

## Verification checklist

- [ ] `curl.exe https://smata-ancient-silence-7864.fly.dev/api/health` returns `"status":"ok"`
- [ ] `fly status` shows one machine `started`
- [ ] `eas env:list --environment preview` shows `EXPO_PUBLIC_API_URL`
- [ ] Installed APK can register, log in and load the Today screen
- [ ] Chat replies (requires `LLM_*` secrets and Gemini quota)
