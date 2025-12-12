# FitTrack - Runner's Fitness Tracker

A cross-platform mobile application for tracking running workouts with GPS, built with Expo React Native, TypeScript, and Supabase.

## Quick Start

### Prerequisites
- Node.js (v18+)
- npm or yarn
- Expo Go app on your phone (recommended) OR Android Studio/iOS Simulator

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm start

# 3. Connect your device:
#    - Option A: Scan QR code with Expo Go app (easiest)
#    - Option B: Press 'a' for Android emulator
#    - Option C: Press 'i' for iOS simulator (Mac only)
```

## Detailed Setup

See [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md) for comprehensive setup guide, troubleshooting, and project structure details.

## Features

- ✅ GPS-based run tracking with real-time metrics
- ✅ User authentication (Signup/Login)
- ✅ Run history and analytics
- ✅ Weekly mileage and pace trend charts
- ✅ Heart health visualization
- ✅ Cloud sync with Supabase
- ✅ Cross-platform (iOS & Android)

## Technology Stack

- **Frontend:** Expo React Native + TypeScript
- **Backend:** Supabase (PostgreSQL + Auth + API)
- **Navigation:** Expo Router
- **Charts:** react-native-chart-kit
- **Styling:** NativeWind/Tailwind CSS

## Project Structure

- `app/` - Screen components (Expo Router file-based routing)
- `components/` - Reusable UI components
- `contexts/` - React Context providers (Auth, Workout, Toast)
- `services/` - API service layers
- `hooks/` - Custom React hooks
- `lib/` - Utility libraries (Supabase client)

## Documentation

- [Requirements Document](./requirements.md) - Complete project specifications
- [Setup Instructions](./SETUP_INSTRUCTIONS.md) - Detailed setup guide
- [Project Presentation](./PROJECT_PRESENTATION.md) - Presentation script

## Notes

- Requires internet connection for authentication and data sync
- GPS tracking works best outdoors with clear sky view
- All data is stored in Supabase cloud database
- User data is secured with Row-Level Security (RLS)

## Get started (Development)

1. Install dependencies
   ```bash
   npm install
   ```

2. Start the app
   ```bash
   npm start
   # or
   npx expo start
   ```

In the output, you'll find options to open the app in:
- [Expo Go](https://expo.dev/go) - Scan QR code with your phone
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/) - Press 'a'
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/) - Press 'i' (Mac only)

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Supabase documentation](https://supabase.com/docs)
- [React Native documentation](https://reactnative.dev/)
