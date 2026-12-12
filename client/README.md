# Smarter Mobile Client

Expo Router + React Native app for the Bango Bie wellness assistant. It talks to the NestJS API in `../api` over HTTPS.

## Features

- **Auth:** JWT Bearer session kept in `expo-secure-store` (`services/auth.ts`)
- **Onboarding:** wellness profile, daily routine windows, notification preferences
- **Today:** timed activity recommendations, activity logging, habit insights
- **Tracking:** meals, sleep, vitals, mood
- **Assistant:** chat with cited guidance (`features/chatbot/`)
- **Reminders:** local notifications that respect routine windows, categories and quiet hours (`services/notifications.ts`)
- **API client:** typed REST client targeting `EXPO_PUBLIC_API_URL` (`services/api.ts`)

## Requirements

- Node.js 22+
- The API running and reachable (local or hosted)
- For testing: Expo Go **matching the project's SDK**, or an Android emulator / iOS simulator

## Setup

```bash
npm install
npx expo install --fix
npx expo-doctor@latest
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` to the API base URL, **without** `/api` and without a trailing slash:

| Target | Value |
|---|---|
| Hosted API | `https://your-app.fly.dev` |
| iOS simulator / web | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| Physical phone, same Wi-Fi | `http://<computer-LAN-IP>:3000` |

Restart Expo after changing `.env`.

## Run

```bash
npx expo start            # add --tunnel if the phone cannot reach your computer
```

Press `a` (Android), `i` (iOS) or `w` (web), or open the project from inside Expo Go. Scanning the QR code with a normal camera app opens nothing useful. Web needs `npx expo install react-dom react-native-web @expo/metro-runtime` first.

## Build an APK

Builds run on Expo's servers (EAS), so Android Studio is not needed. Run from `client/`.

`eas.json`:

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "preview": {
      "distribution": "internal",
      "environment": "preview",
      "android": { "buildType": "apk" }
    },
    "production": { "autoIncrement": true, "environment": "production" }
  }
}
```

```bash
npm i -g eas-cli
eas login
eas env:create --name EXPO_PUBLIC_API_URL --value "https://your-app.fly.dev" --environment preview --visibility plaintext
eas env:list --environment preview
eas build -p android --profile preview
```

Open the build link on the phone, download the `.apk`, and allow "Install unknown apps". The installed app is standalone: it needs only internet access and the hosted API.

The API URL is baked in at build time. Changing it requires a new build.

### App identity (`app.json`)

- `android.package`: `com.bangobie.app` (do not change after publishing)
- `android.versionCode`: increase for each Play upload (`autoIncrement` handles this on the `production` profile)
- `icon` (1024×1024 PNG, no transparency) and `android.adaptiveIcon.foregroundImage` (1024×1024 PNG, logo inside the central area): without them the default Expo icon is used

### Play Store

```bash
eas build -p android --profile production    # produces an .aab
eas submit -p android --profile production
```

Play requires a privacy policy URL and the health-app and data-safety declarations.

## Project layout

| Folder | Purpose |
|---|---|
| `app/` | Expo Router routes: `(auth)`, `onboarding`, `(tabs)`, `chatbot` |
| `features/<domain>/` | Screen logic and components: `activities`, `auth`, `chatbot`, `insights`, `nutrition`, `profile`, `wellness` |
| `components/` | Shared UI: `Button`, `Card`, `ChipGroup`, `TextField` |
| `contexts/` | `AuthContext`: session, profile, routine, reminder sync |
| `hooks/` | `useAuth`, `useAsyncData`, `useSubmit` |
| `services/` | `api.ts`, `auth.ts`, `notifications.ts` |
| `types/`, `utils/`, `assets/` | Interfaces, formatting/theme/time helpers, images |

The routine editor lives in `features/profile/` and is shared by onboarding and the Profile tab.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Expo Go will not open the project | SDK mismatch. Run `npm ls expo`, install the matching Expo Go from expo.dev/go, pin versions instead of `"latest"`, then `npx expo start -c` |
| "Cannot reach the server" | Wrong `EXPO_PUBLIC_API_URL`, API stopped, or the value changed after the build. Check `eas env:list`, rebuild |
| `Project root directory not found` | Run the command inside the folder containing `package.json` (`client/`) |
| EAS build fails at **Prebuild** | Read the Prebuild log on the build page. Usual cause: missing or non-PNG icon files referenced in `app.json` |
| `Names may contain only letters, numbers, and underscores` | Pass `--name` and `--value` as separate flags, not `NAME=value` |
| Expo icon shown on the installed app | No `icon` / `adaptiveIcon` configured; add them and rebuild |
