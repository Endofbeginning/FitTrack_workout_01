# FitTrack Presentation - Quick Reference Guide

## 📋 **PART 1: [Student 1 Name] - Backend & Core Functionality**
*Duration: ~22-27 minutes*

### Key Points to Cover:

#### 1. Project Overview (3-4 min)
- Cross-platform mobile app for runners
- Expo React Native + TypeScript + Supabase
- Focus on GPS tracking and analytics

#### 2. Database Architecture (5-6 min)
- **4 main tables:** users, runs, run_points, run_splits
- Row-Level Security (RLS) for data privacy
- Foreign key relationships
- Automatic triggers for user profile creation

#### 3. Authentication (4-5 min)
- Supabase Auth with JWT tokens
- AuthContext for global state
- AuthGuard for route protection
- Secure token storage

#### 4. GPS Tracking (7-8 min)
- Expo Location SDK
- Haversine formula for distance
- Outlier filtering (>50m jumps)
- Workout lifecycle: Start → Pause → Resume → End
- Splits calculation (1km/1mile)

#### 5. Data Services (3-4 min)
- Run Service (save runs, points, splits)
- User Service (profile management)
- Supabase API integration

---

## 📋 **PART 2: [Student 2 Name] - Frontend & Analytics**
*Duration: ~24-29 minutes*

### Key Points to Cover:

#### 1. UI/UX Design (4-5 min)
- NativeWind/Tailwind CSS
- Dark theme optimized for runners
- Reusable component library
- Navigation structure

#### 2. Home Dashboard (4-5 min)
- Weekly summary cards
- All-time statistics
- Recent runs with categorization
- Floating timer widget

#### 3. Run Screen (5-6 min)
- Large timer display
- Real-time metrics (distance, pace, calories)
- GPS status indicator
- Large control buttons

#### 4. Analytics (6-7 min)
- **Weekly Activity:** Progress bars for days
- **Mileage Chart:** Daily (week) or monthly (6 months)
- **Pace Trends:** Line chart with pace over time
- **Heart Health:** Derived metric from pace
- Independent toggles for each chart

#### 5. UX Polish (3-4 min)
- Error handling
- Performance optimizations
- Accessibility features
- User feedback systems

#### 6. Future Work (2-3 min)
- Testing approach
- Deployment readiness
- Future enhancements

---

## 🎯 **Key Technologies to Mention:**

**Backend (Part 1):**
- Supabase (PostgreSQL + Auth + API)
- Expo Location SDK
- React Context API
- TypeScript interfaces

**Frontend (Part 2):**
- Expo React Native
- NativeWind/Tailwind
- react-native-chart-kit
- Expo Router

---

## 💡 **Demo Flow Suggestions:**

1. **Start with Login** → Show authentication
2. **Navigate Home** → Show dashboard
3. **Start a Run** → Show GPS tracking (if possible)
4. **View Analytics** → Show charts and toggles
5. **Check Profile** → Show user management

---

## ❓ **Potential Questions & Answers:**

**Q: How accurate is the GPS tracking?**
A: We use high accuracy mode, update every second or 5 meters, and filter outliers to ensure accuracy.

**Q: How do you handle GPS signal loss?**
A: We gracefully handle gaps without corrupting data. Distance calculation resumes when signal returns.

**Q: Can it work offline?**
A: Yes, runs can be tracked offline and synced to cloud when connection is available.

**Q: Why Supabase instead of Firebase?**
A: PostgreSQL offers better relational data structure, RLS for security, and SQL query flexibility.

**Q: How did you divide the work?**
A: Student 1 focused on backend, database, GPS tracking, and data services. Student 2 focused on UI, analytics, charts, and user experience.

---

## 📝 **Transition Script:**

**From Part 1 to Part 2:**
"Now that [Student 1] has covered the backend architecture and core tracking functionality, I'll walk you through how we built the user interface, analytics visualizations, and overall user experience."

**At Conclusion:**
"Together, we've built a complete running tracker app. The backend provides robust data management and accurate GPS tracking, while the frontend delivers an intuitive and visually appealing experience for runners to track their progress."

