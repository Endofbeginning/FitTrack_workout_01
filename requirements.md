FitTrack: A Cross-Platform Fitness Tracker for Runners - Requirements Document

1. Project Overview
Objective: Build **FitTrack**, a cross-platform mobile fitness app focused specifically on **running**, providing reliable GPS run tracking, runner-focused metrics, and cloud sync using:
    • Expo React Native (Frontend)
    • Supabase (Backend, Database & Auth)
    • NativeWind (Tailwind-style UI for React Native)

Key Differentiators:
    • Accurate, runner-focused GPS tracking and pacing metrics
    • Clear visualizations of weekly mileage and pacing trends
    • Cloud sync with offline-first behavior across devices

2. Functional Requirements

    2.1 Authentication (Supabase)
        • User Signup:
            o Email/password signup using Supabase Auth
            o Basic validation (email format, minimum password length)
        • User Login:
            o Login via email/password
            o Persisted session handling using Supabase session/JWT
        • Logout:
            o Clear Supabase session
            o Navigate user back to authentication stack
        • Error Handling:
            o Display auth errors (invalid credentials, network issues)
            o Inline field errors for email/password when applicable

    2.2 Run Tracking (GPS-Based)
        • Start Run:
            o Single activity type: Run (no multi-sport options)
            o Optional input: run title (e.g., "Tempo Run"), shoe, and perceived effort
            o Request foreground location permission on first start
            o Initialize tracking session with start timestamp
        • Active Run Tracking:
            o Continuously record GPS points:
                - Latitude, longitude, timestamp, altitude, speed/pace
            o Display live stats:
                - Elapsed time
                - Distance (meters → km/mi based on settings)
                - Current pace and average pace
            o Optional secondary stats:
                - Lap/split pace (per km or mile)
                - Elevation gain (if available from GPS)
            o GPS Status Indicator:
                - Searching / Locked / Weak Signal
        • Splits:
            o Auto-split every 1 km or 1 mile (based on units)
            o Show per-split pace in the run summary
        • Pause & Resume:
            o Pause run (stop GPS updates, freeze duration and distance)
            o Resume run (restart GPS updates and duration, ignoring paused time)
        • End Run:
            o Stop GPS updates
            o Finalize metrics:
                - Total distance, total time, average pace, splits
                - Optional estimated calories
            o Save run data (summary + GPS points + splits) to Supabase
        • Cancel Run:
            o Discard current session without saving to Supabase
            o Reset state and return to main screen
        • Error Handling:
            o Clear message if location permission is denied or revoked
            o Gracefully handle GPS errors or missing points with fallback UI

    2.3 Run History & Analytics
        • Run List:
            o List view of past runs for the authenticated user
            o Each item shows:
                - Date and time
                - Run title (or default "Run")
                - Distance and duration
                - Average pace
            o Sorted in descending chronological order (newest first)
            o Optional filter: by date range (This week / This month / All)
        • Run Detail:
            o Show full summary:
                - Distance, duration, average pace, best split, elevation gain
                - Start/end timestamps
            o Splits section:
                - Table or list of splits with distance and split pace
            o Route map:
                - Display route using recorded GPS points on a map
                - Start/finish markers
        • Runner Analytics:
            o Weekly Mileage:
                - Total distance run per week (bar chart)
            o Weekly Time:
                - Total running time per week
            o Pace Trends:
                - Average run pace over time (line chart)
            o Streaks (optional v1+):
                - Count of consecutive days/weeks with at least one run

    2.4 Profile & Runner Settings
        • Runner Profile:
            o View/edit:
                - Display name
                - Height and weight (for optional calorie estimates)
                - Preferred units:
                    • Distance: km or miles
                    • Pace: min/km or min/mile
            o Optional:
                - Primary shoe / shoe rotation (for future tracking)
        • App Settings:
            o Units:
                - Toggle between metric and imperial
            o GPS Accuracy Mode:
                - High Accuracy (more battery usage, better tracking)
                - Balanced (less frequent GPS updates)
            o Auto-Split Distance:
                - Choose split distance (1 km or 1 mile)
            o Theme (optional):
                - Light / Dark / System

    2.5 UI/UX (NativeWind/Tailwind)
        • Design System:
            o Use NativeWind/Tailwind utility classes for:
                - Layout (flex, gap, padding, margin)
                - Typography (font sizes, weights)
                - Colors and theming
        • Navigation:
            o Auth stack for login/signup
            o Main tabs/stack:
                - Home (dashboard)
                - Run (start/active run)
                - History (run list)
                - Profile/Settings
        • General UX:
            o Large, easy-to-tap controls for Start, Pause, Resume, End
            o Always-visible core stats during a run
            o Run summary screen immediately after ending a run
            o Loading indicators for network calls and GPS initialization

3. Technical Specifications

    3.1 Supabase Setup
        • Authentication:
            o Use Supabase Auth for email/password login and signup.
        • Database Schema (Runner-Focused):
            o users
                - id (UUID, matches Supabase auth user id)
                - display_name (text)
                - height_cm (numeric, nullable)
                - weight_kg (numeric, nullable)
                - distance_unit (text: "km" | "mi")
                - pace_unit (text: "min_per_km" | "min_per_mile")
                - created_at, updated_at (timestamps)
            o runs
                - id (UUID, primary key)
                - user_id (UUID, foreign key → users.id)
                - title (text, nullable)
                - started_at (timestamp)
                - ended_at (timestamp)
                - duration_sec (integer)
                - distance_meters (numeric)
                - avg_pace_sec_per_km (numeric)
                - elevation_gain_meters (numeric, nullable)
                - calories_estimate (numeric, nullable)
                - perceived_effort (integer, nullable, e.g., 1–10)
                - created_at, updated_at (timestamps)
            o run_points
                - id (bigint or UUID)
                - run_id (UUID, foreign key → runs.id)
                - sequence_index (integer)
                - timestamp (timestamp)
                - latitude (numeric)
                - longitude (numeric)
                - altitude (numeric, nullable)
                - accuracy (numeric, nullable)
                - speed (numeric, nullable)
            o run_splits
                - id (bigint or UUID)
                - run_id (UUID, foreign key → runs.id)
                - split_index (integer)
                - distance_meters (numeric)
                - duration_sec (integer)
                - pace_sec_per_km (numeric)
        • Row-Level Security:
            o Enable RLS for runs, run_points, and run_splits.
            o Policies:
                - Users can only access rows where user_id = auth.uid().

    3.2 GPS & Location Stack
        • Libraries:
            o expo-location for foreground GPS tracking
            o expo-task-manager for future background tracking
            o react-native-maps (MapView) for displaying routes
        • Foreground Tracking:
            o Request permission via Location.requestForegroundPermissionsAsync()
            o Start tracking with Location.watchPositionAsync() using:
                - accuracy: High or Highest
                - timeInterval: ~1000 ms
                - distanceInterval: ~5 meters
        • Distance & Pace:
            o Use Haversine formula between consecutive GPS points to accumulate distance_meters.
            o Outlier filtering:
                - Ignore GPS segments with unrealistic jumps (e.g., > 50 m in 1 second).
            o Pace:
                - Derive current pace and average pace from distance/time.
        • Splits:
            o Determine split boundaries based on configured unit (1 km or 1 mile).
            o Aggregate distance/time per split from run_points.
        • Background Tracking (Future Phase):
            o Use Location.startLocationUpdatesAsync(taskName, options) and TaskManager.defineTask(taskName, handler).
            o Configure platform-specific requirements (iOS Info.plist, Android permissions) when enabled.

    3.3 Component & Navigation Architecture
        • Navigation (Expo Router example):
            o (auth) routes:
                - /(auth)/login
                - /(auth)/signup
            o (tabs) routes:
                - /(tabs)/index (Home/Dashboard)
                - /(tabs)/run (Start/Active run screen)
                - /(tabs)/history (Run list)
                - /(tabs)/profile (Profile & Settings)
            o Run detail:
                - /run/[id] (detailed view for a single run)
        • Core Hooks/Services:
            o useWorkoutTracking (running-focused):
                - Manages lifecycle: start, pause, resume, end, cancel
                - Manages GPS subscription, points, distance, duration, and splits
                - Returns payloads ready for saving to Supabase
            o runService:
                - createRun(payload)
                - getRunsForUser(userId)
                - getRunById(id)
            o authService:
                - signup(email, password)
                - login(email, password)
                - logout()
                - getCurrentUser()

    3.4 UI & Styling
        • NativeWind Configuration:
            o Tailwind config adapted to React Native:
                - Colors: primary, background, accent, success, error
                - Spacing and typography scales for consistent design
        • Reusable UI Elements:
            o PrimaryButton, SecondaryButton
            o StatCard (e.g., Distance, Time, Pace)
            o Chip/Tag component (for pace zones or labels like “Tempo”, “Long Run” – future)
        • Charts:
            o Use react-native-svg + a chart library (victory-native or chart-kit)
            o Charts include:
                - Weekly mileage bar chart
                - Pace over time line chart

4. Non-Functional Requirements
    • Performance:
        o Run list must load in <1s when data is cached locally.
        o GPS updates should not cause noticeable UI lag on mid-range phones.
    • Reliability:
        o Handle temporary GPS loss (e.g., tunnels) without crashing.
        o Log errors for debugging while keeping user messages simple.
    • Security:
        o Supabase RLS enforced; no unauthenticated access to user data.
        o Supabase keys stored using environment variables, not hard-coded.
    • Offline Behavior:
        o Ability to track and end a run while offline.
        o Save run locally first and sync to Supabase when network is available.
    • Accessibility:
        o Large tap targets for critical controls (Start, Pause, Resume, End).
        o Sufficient color contrast for text and stats.
        o Add basic accessibility labels for key stats and buttons.
    • Error Handling:
        o Global error boundary for unexpected runtime errors.
        o User-friendly error messages for:
            - Network failures
            - GPS permission issues
            - Supabase errors
    • Testing:
        o Unit tests for:
            - Distance calculation (Haversine)
            - Pace and splits calculation with pause/resume
            - Run payload creation
        o Integration tests for a full run flow (start → run → end → save → history → detail), where possible.

5. Development Milestones
    a) Phase 1: Project Setup & Auth (2 days)
        • Initialize Expo project with TypeScript and Expo Router.
        • Set up NativeWind/Tailwind styling.
        • Configure Supabase client & implement signup/login/logout flows.
    b) Phase 2: Run Tracking Core (3 days)
        • Implement useWorkoutTracking hook focused on running.
        • Implement Start/Active run UI with live time, distance, and pace.
        • Handle pause/resume/end and basic error states.
    c) Phase 3: Supabase Run Storage & History (3 days)
        • Create Supabase schema for users, runs, run_points, and run_splits.
        • Save completed runs and GPS points/splits.
        • Build run history list and run detail screens with map and splits.
    d) Phase 4: Runner Analytics & Polish (2 days)
        • Add weekly mileage and pace trend charts.
        • Implement profile/settings (units, basic runner profile fields).
        • UX polish, performance tweaks, and basic automated tests.

6. Risk Management
    • Risk: Location Permission Denied by Runner
      Mitigation:
        o Clear pre-permission explanation of why GPS is needed.
        o Non-blocking home screen explaining limited functionality.
    • Risk: Inaccurate GPS Data in Urban Environments
      Mitigation:
        o Outlier filtering based on max speed/distance jumps.
        o Optional future: smoothing algorithms or combining signals.
    • Risk: High Battery Usage During Long Runs
      Mitigation:
        o GPS accuracy and interval tuning.
        o Explain “High Accuracy vs Balanced” in settings.
    • Risk: Supabase Connectivity Issues
      Mitigation:
        o Local-first storage for completed runs with queued sync.
        o Clear “sync pending” indicators and retry mechanisms.
    • Risk: Platform Differences (iOS vs Android)
      Mitigation:
        o Test GPS behavior, permissions, and background limits on both platforms.
        o Adjust configuration and documentation per OS.

7. Appendix
    • Supabase Docs: https://supabase.com/docs
    • Expo Docs: https://docs.expo.dev/
    • Expo Location (GPS) SDK: https://docs.expo.dev/versions/latest/sdk/location/
    • Expo Task Manager (Background Tasks): https://docs.expo.dev/versions/latest/sdk/task-manager/
    • React Native Maps (Expo MapView): https://docs.expo.dev/versions/latest/sdk/map-view/
    • NativeWind (Tailwind for React Native): https://www.nativewind.dev/
    • Tailwind CSS Docs: https://tailwindcss.com/docs
    • Expo Router Documentation: https://expo.github.io/router
