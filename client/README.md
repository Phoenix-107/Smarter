# Bango Bie Mobile Client

Expo Router + React Native client for the Bango Bie wellness assistant.
Connects to the NestJS + PostgreSQL + Prisma API in `../api`.

## Features & Stack

- **Navigation & UI**: Expo Router (`app/`) + React Native components (`components/`, `features/`)
- **Authentication**: JWT Bearer sessions stored securely with `expo-secure-store` on iOS/Android (`services/auth.ts`)
- **Notifications**: Local time-based reminders via `expo-notifications` (`services/notifications.ts`) honoring the user's routine windows, reminder categories, and quiet hours
- **API Client**: Typed REST client (`services/api.ts`) targeting `EXPO_PUBLIC_API_URL`

## Setup & Run

1. Start PostgreSQL and the backend API in `../api` (see [../api/README.md](../api/README.md)).
2. Install dependencies and align Expo packages:
   ```bash
   npm install
   npx expo install --fix
   ```
3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `EXPO_PUBLIC_API_URL` according to your target device:
   - iOS Simulator / Web: `http://localhost:3000`
   - Android Emulator: `http://10.0.2.2:3000`
   - Physical Device (same Wi-Fi): `http://<PC-LAN-IP>:3000`
4. Start Expo:
   ```bash
   npx expo start
   ```
   Press `w` for web preview, `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

## Directory Layout

| Folder | Purpose |
|---|---|
| `app/` | Thin Expo Router routes: `(auth)`, `onboarding`, `(tabs)`, `chatbot` |
| `features/<domain>/` | Domain screen logic and components (`activities`, `auth`, `chatbot`, `insights`, `nutrition`, `profile`, `wellness`) |
| `components/` | Reusable UI primitives (`Button`, `Card`, `ChipGroup`, `TextField`, etc.) |
| `contexts/` | `AuthContext` managing session state, wellness profile, routine, and reminder sync |
| `hooks/` | Shared hooks (`useAuth`, `useAsyncData`, `useSubmit`) |
| `services/` | `api.ts` (HTTP), `auth.ts` (`expo-secure-store`), `notifications.ts` (`expo-notifications`) |
| `types/`, `utils/`, `assets/` | Shared TypeScript interfaces, formatting/theme/time helpers, and local media |

Note: The routine editor lives in `features/profile/` and is shared between onboarding and the Profile tab.
