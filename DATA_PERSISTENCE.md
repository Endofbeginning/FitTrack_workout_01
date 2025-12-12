# Data Persistence Guide

## Overview

This document ensures that **ALL user data** is properly saved to Supabase backend. Every piece of data created or modified in the app is persisted to the database.

## Data Flow Architecture

```
User Action → Service Layer → Supabase → Database
                ↓
         Error Handling & Retry
                ↓
         Success Confirmation
```

## What Gets Saved to Supabase

### 1. User Profile Data (`users` table)
- ✅ Display name
- ✅ Height (cm)
- ✅ Weight (kg)
- ✅ Distance unit preference (km/mi)
- ✅ Pace unit preference (min/km or min/mile)
- ✅ All updates are saved immediately

**Service:** `services/user-service.ts`
- `updateProfile()` - Saves all profile changes

### 2. Run Data (`runs` table)
- ✅ Run title
- ✅ Start/end timestamps
- ✅ Duration (seconds)
- ✅ Distance (meters)
- ✅ Average pace
- ✅ Elevation gain
- ✅ Calories estimate
- ✅ Perceived effort (1-10)

**Service:** `services/run-service.ts`
- `createRun()` - Creates complete run record
- `updateRun()` - Updates run metadata

### 3. GPS Tracking Points (`run_points` table)
- ✅ **ALL GPS points** are saved (can be hundreds/thousands per run)
- ✅ Batch inserted for performance (1000 points per batch)
- ✅ Sequence index, timestamp, lat/long
- ✅ Altitude, accuracy, speed (when available)

**Service:** `services/run-service.ts`
- `createRun()` - Batch inserts all GPS points atomically

### 4. Run Splits (`run_splits` table)
- ✅ **ALL splits** are saved (every km or mile)
- ✅ Split index, distance, duration, pace
- ✅ Saved as part of run creation

**Service:** `services/run-service.ts`
- `createRun()` - Inserts all splits atomically

## Data Persistence Guarantees

### Atomic Operations
- Run creation uses a multi-step process that ensures:
  1. Run record is created first
  2. GPS points are batch inserted
  3. Splits are inserted
  4. If any step fails, previous steps are rolled back

### Error Handling
- All service methods return `{ data, error }` pattern
- Errors are caught and returned (never thrown)
- Failed operations can be retried using `persistWithRetry()`

### Batch Operations
- GPS points are inserted in batches of 1000 for optimal performance
- Supabase handles batch inserts efficiently
- Large runs (10,000+ points) are supported

## Usage Examples

### Saving a Complete Run

```typescript
import { runService } from '@/services/run-service';

const runData = {
  title: 'Morning Run',
  started_at: '2025-01-15T06:00:00Z',
  ended_at: '2025-01-15T06:42:00Z',
  duration_sec: 2520,
  distance_meters: 8000,
  avg_pace_sec_per_km: 315,
  elevation_gain_meters: 120,
  calories_estimate: 450,
  perceived_effort: 7,
  run_points: [
    { sequence_index: 0, timestamp: '...', latitude: 40.7128, longitude: -74.0060, ... },
    // ... hundreds or thousands more points
  ],
  run_splits: [
    { split_index: 0, distance_meters: 1000, duration_sec: 315, pace_sec_per_km: 315 },
    // ... more splits
  ],
};

const { data, error } = await runService.createRun(runData);
if (error) {
  // Handle error - data was NOT saved
} else {
  // Success - ALL data is saved to Supabase
}
```

### Updating User Profile

```typescript
import { userService } from '@/services/user-service';

const { error } = await userService.updateProfile({
  display_name: 'John Runner',
  height_cm: 175,
  weight_kg: 70,
  distance_unit: 'km',
});
// Changes are immediately saved to Supabase
```

## Row-Level Security (RLS)

All tables have RLS enabled:
- ✅ Users can only access their own data
- ✅ All queries automatically filter by `user_id = auth.uid()`
- ✅ No user can access another user's data
- ✅ All inserts automatically include the authenticated user's ID

## Offline Support (Future Enhancement)

For offline-first support, consider:
1. Store data locally using AsyncStorage/SQLite
2. Queue failed operations
3. Sync when connection is restored
4. Use Supabase real-time subscriptions for conflict resolution

## Performance Considerations

### GPS Points
- Batch inserts (1000 points per batch)
- Indexed on `run_id` and `sequence_index` for fast queries
- Can handle runs with 10,000+ points efficiently

### Queries
- All queries use indexes
- Pagination supported via `limit()` parameter
- Date range queries optimized with indexes

## Testing Data Persistence

### Verify Data is Saved

1. **Check Supabase Dashboard**
   - Go to Table Editor
   - Verify data appears in tables
   - Check timestamps are correct

2. **Query from App**
   - Use `getRunsForUser()` to fetch saved runs
   - Verify all fields are present
   - Check GPS points and splits are included

3. **Test Error Scenarios**
   - Disconnect network during save
   - Verify error is returned
   - Retry with `persistWithRetry()`

## Best Practices

1. **Always check for errors** after save operations
2. **Use transactions** for multi-step operations (already implemented)
3. **Batch large datasets** (GPS points)
4. **Handle network failures** gracefully
5. **Provide user feedback** on save status
6. **Log errors** for debugging

## Monitoring

- Check Supabase logs for failed operations
- Monitor table sizes (GPS points can grow large)
- Set up alerts for failed inserts
- Track API usage in Supabase dashboard

