# FitTrack - Setup and Running Instructions

## Prerequisites

Before running the app, ensure you have the following installed:

1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version` and `npm --version`

2. **Expo CLI** (optional, but recommended)
   - Install globally: `npm install -g expo-cli`
   - Or use npx (no installation needed)

3. **For Mobile Testing:**
   - **Option A (Easiest):** Install Expo Go app on your phone
     - iOS: Download from App Store
     - Android: Download from Google Play Store
   - **Option B:** Use Android Emulator or iOS Simulator (requires additional setup)

## Setup Steps

### 1. Extract/Clone the Project

```bash
# Navigate to the project directory
cd FitTrack
```

### 2. Install Dependencies

```bash
# Install all required packages
npm install
```

This will install all dependencies listed in `package.json` including:
- Expo and React Native libraries
- Supabase client
- Chart libraries
- Navigation libraries
- And other dependencies

### 3. Configure Environment Variables

The app uses Supabase for backend services. The configuration is already set in `app.json`:

```json
"extra": {
  "supabaseUrl": "https://owebnnhxiqiogjzftpnb.supabase.co",
  "supabaseAnonKey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Note:** If you need to use a different Supabase instance, you can:
- Update the values in `app.json` under the `extra` section
- Or create a `.env` file and configure environment variables (requires additional setup)

### 4. Start the Development Server

```bash
# Start Expo development server
npm start

# Or use npx (if Expo CLI is not installed globally)
npx expo start
```

This will:
- Start the Metro bundler
- Open a web interface in your browser
- Display a QR code for connecting devices
- Show options to open on different platforms

### 5. Run on Your Device/Emulator

#### Option A: Using Expo Go (Recommended for Testing)

1. **Install Expo Go** on your phone:
   - iOS: https://apps.apple.com/app/expo-go/id982107779
   - Android: https://play.google.com/store/apps/details?id=host.exp.exponent

2. **Connect to the same WiFi network** as your computer

3. **Scan the QR code:**
   - **iOS:** Open Camera app and scan the QR code
   - **Android:** Open Expo Go app and tap "Scan QR code"

4. The app will load on your device

#### Option B: Using Android Emulator

1. Install Android Studio: https://developer.android.com/studio
2. Set up an Android Virtual Device (AVD)
3. Start the emulator
4. In the Expo terminal, press `a` to open on Android emulator

#### Option C: Using iOS Simulator (Mac only)

1. Install Xcode from Mac App Store
2. Install Xcode Command Line Tools
3. In the Expo terminal, press `i` to open on iOS simulator

#### Option D: Using Web Browser (Limited functionality)

```bash
# Press 'w' in the Expo terminal, or run:
npm run web
```

**Note:** GPS tracking will not work in web browser. Use for UI testing only.

## Troubleshooting

### Common Issues

1. **Port 8081 already in use:**
   ```bash
   # Kill the process using port 8081
   # On Windows:
   netstat -ano | findstr :8081
   taskkill /PID <PID> /F
   
   # On Mac/Linux:
   lsof -ti:8081 | xargs kill -9
   ```

2. **Metro bundler cache issues:**
   ```bash
   # Clear cache and restart
   npx expo start --clear
   ```

3. **Node modules issues:**
   ```bash
   # Delete node_modules and reinstall
   rm -rf node_modules
   npm install
   ```

4. **Expo Go connection issues:**
   - Ensure phone and computer are on the same WiFi network
   - Try using Tunnel mode: `npx expo start --tunnel`
   - Check firewall settings

5. **GPS/Location not working:**
   - Ensure location permissions are granted
   - For physical devices, test outdoors for better GPS signal
   - Emulators may have limited GPS simulation

## Available Scripts

The following scripts are available in `package.json`:

- `npm start` - Start Expo development server
- `npm run android` - Start and open on Android emulator
- `npm run ios` - Start and open on iOS simulator (Mac only)
- `npm run web` - Run in web browser
- `npm run lint` - Run ESLint to check code quality

## Project Structure

```
FitTrack/
├── app/                    # Main application screens (Expo Router)
│   ├── (tabs)/            # Tab navigation screens
│   │   ├── index.tsx      # Home screen
│   │   ├── analysis.tsx   # Analytics screen
│   │   └── profile.tsx    # Profile screen
│   ├── run.tsx            # Run tracking screen
│   ├── login.tsx          # Login screen
│   └── signup.tsx         # Signup screen
├── components/            # Reusable UI components
├── contexts/              # React Context providers
│   ├── auth-context.tsx   # Authentication state
│   ├── workout-context.tsx # Workout/tracking state
│   └── toast-context.tsx  # Toast notifications
├── services/              # API service layers
│   ├── auth-service.ts    # Authentication API calls
│   ├── run-service.ts     # Run data API calls
│   └── user-service.ts    # User profile API calls
├── hooks/                 # Custom React hooks
├── lib/                   # Utility libraries
│   └── supabase.ts        # Supabase client configuration
├── app.json               # Expo configuration
├── package.json           # Dependencies and scripts
└── requirements.md        # Project requirements document
```

## Testing the App

### 1. Authentication Flow

1. Launch the app
2. You'll see the Login screen
3. Click "Sign Up" to create a new account
4. Enter email, password, and display name
5. After signup, you'll be redirected to the Home screen

### 2. GPS Tracking

1. From Home screen, tap "Start Run"
2. Grant location permissions when prompted
3. Tap "START" button to begin tracking
4. The app will:
   - Start GPS tracking
   - Display real-time timer, distance, and pace
   - Show GPS signal strength
5. Tap "PAUSE" to pause, then "RESUME" or "END"
6. After ending, the run is saved automatically

### 3. Viewing Analytics

1. Navigate to "Analysis" tab
2. View:
   - Weekly activity summary
   - Weekly mileage chart (toggle between Week/Month views)
   - Pace trends chart
   - Heart health metrics

### 4. Profile Management

1. Navigate to "Profile" tab
2. View and edit user profile information

## Important Notes

1. **Supabase Backend:** The app connects to a live Supabase backend. All data is stored in the cloud.

2. **GPS Functionality:**
   - Works best outdoors with clear sky view
   - May require a few seconds to acquire GPS lock
   - Emulators have limited GPS simulation capabilities

3. **Authentication:**
   - New accounts are created in the Supabase database
   - Email verification may be disabled (check Supabase settings)
   - Each user's data is isolated via Row-Level Security

4. **Data Persistence:**
   - All runs are saved to Supabase database
   - Data persists across app restarts
   - Requires internet connection for saving runs

## Building for Production

If you want to build a production version:

```bash
# Build for Android
eas build --platform android

# Build for iOS (requires Apple Developer account)
eas build --platform ios
```

Note: This requires Expo Application Services (EAS) account setup.

## Support

If you encounter any issues:

1. Check the troubleshooting section above
2. Review Expo documentation: https://docs.expo.dev/
3. Check Supabase documentation: https://supabase.com/docs
4. Verify all prerequisites are installed correctly

## Quick Start Summary

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm start

# 3. Scan QR code with Expo Go app on your phone
# OR press 'a' for Android emulator / 'i' for iOS simulator
```

That's it! The app should now be running on your device or emulator.

