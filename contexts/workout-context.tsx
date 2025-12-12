import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import * as Location from 'expo-location';
import type { RunPoint, RunSplit } from '@/services/run-service';

export type WorkoutStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface WorkoutState {
  status: WorkoutStatus;
  elapsedTime: number; // seconds
  distance: number; // meters
  currentPace: number; // seconds per km
  averagePace: number; // seconds per km
  calories: number;
  elevationGain: number; // meters
  points: RunPoint[];
  splits: RunSplit[];
  gpsStatus: 'searching' | 'locked' | 'weak';
}

interface WorkoutContextType {
  state: WorkoutState;
  start: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  end: () => void;
  cancel: () => void;
}

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

// Haversine formula to calculate distance between two coordinates
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Filter out unrealistic GPS jumps
function isValidPoint(
  prevPoint: RunPoint | null,
  currentPoint: RunPoint,
  timeDiff: number
): boolean {
  if (!prevPoint) return true;

  const distance = calculateDistance(
    prevPoint.latitude,
    prevPoint.longitude,
    currentPoint.latitude,
    currentPoint.longitude
  );

  // Ignore jumps > 50m in 1 second (unrealistic for running)
  const maxSpeed = 50; // meters per second
  if (timeDiff > 0 && distance / timeDiff > maxSpeed) {
    return false;
  }

  return true;
}

export function WorkoutProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WorkoutState>({
    status: 'idle',
    elapsedTime: 0,
    distance: 0,
    currentPace: 0,
    averagePace: 0,
    calories: 0,
    elevationGain: 0,
    points: [],
    splits: [],
    gpsStatus: 'searching',
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const isSubscribedRef = useRef<boolean>(false);
  const startTimeRef = useRef<number | null>(null);
  const pausedTimeRef = useRef<number>(0);
  const lastPointRef = useRef<RunPoint | null>(null);
  const splitDistanceRef = useRef<number>(0);
  const splitStartTimeRef = useRef<number | null>(null);
  const lastElevationRef = useRef<number | null>(null);

  // Timer effect
  useEffect(() => {
    if (state.status === 'running') {
      intervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          const now = Date.now();
          const elapsed = Math.floor((now - startTimeRef.current - pausedTimeRef.current) / 1000);
          setState(prev => ({ ...prev, elapsedTime: elapsed }));
        }
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.status]);

  // Cleanup effect - remove subscription on unmount
  useEffect(() => {
    return () => {
      isSubscribedRef.current = false;

      if (locationSubscriptionRef.current) {
        try {
          const subscription = locationSubscriptionRef.current;
          if (subscription && typeof subscription.remove === 'function') {
            subscription.remove();
          }
        } catch (error) {
          console.warn('Could not remove location subscription on cleanup:', error);
        } finally {
          locationSubscriptionRef.current = null;
        }
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const updateMetrics = useCallback((newPoint: RunPoint) => {
    setState(prev => {
      let newDistance = prev.distance;
      let newElevationGain = prev.elevationGain;

      if (lastPointRef.current) {
        const distanceDelta = calculateDistance(
          lastPointRef.current.latitude,
          lastPointRef.current.longitude,
          newPoint.latitude,
          newPoint.longitude
        );
        newDistance = prev.distance + distanceDelta;

        // Calculate elevation gain
        if (newPoint.altitude && lastElevationRef.current !== null) {
          const elevationDelta = newPoint.altitude - lastElevationRef.current;
          if (elevationDelta > 0) {
            newElevationGain = prev.elevationGain + elevationDelta;
          }
        }
      }

      // Update elevation reference
      if (newPoint.altitude !== null && newPoint.altitude !== undefined) {
        lastElevationRef.current = newPoint.altitude;
      }

      // Calculate current pace (last 10 seconds of movement)
      const recentPoints = [...prev.points.slice(-5), newPoint];
      let currentPace = 0;
      if (recentPoints.length >= 2) {
        const firstPoint = recentPoints[0];
        const lastPoint = recentPoints[recentPoints.length - 1];
        const timeDiff =
          (new Date(lastPoint.timestamp).getTime() - new Date(firstPoint.timestamp).getTime()) /
          1000;
        const distanceDiff = calculateDistance(
          firstPoint.latitude,
          firstPoint.longitude,
          lastPoint.latitude,
          lastPoint.longitude
        );
        if (timeDiff > 0 && distanceDiff > 0) {
          currentPace = (timeDiff / distanceDiff) * 1000; // seconds per km
        }
      }

      // Calculate average pace
      const elapsedSeconds = prev.elapsedTime;
      let averagePace = 0;
      if (elapsedSeconds > 0 && newDistance > 0) {
        averagePace = (elapsedSeconds / newDistance) * 1000; // seconds per km
      }

      // Estimate calories (rough estimate: 1 kcal per kg per km)
      const caloriesPerKm = 1; // This should be based on user weight
      const calories = (newDistance / 1000) * caloriesPerKm * 70; // Assuming 70kg average

      // Check for splits (every 1km)
      const newSplits = [...prev.splits];
      const splitDistance = 1000; // 1km
      const currentSplitDistance = splitDistanceRef.current + (newDistance - prev.distance);

      if (currentSplitDistance >= splitDistance && splitStartTimeRef.current) {
        const splitTime = Math.floor(
          (Date.now() - splitStartTimeRef.current - pausedTimeRef.current) / 1000
        );
        const splitPace = splitTime > 0 ? (splitTime / splitDistance) * 1000 : 0;

        newSplits.push({
          split_index: newSplits.length,
          distance_meters: splitDistance,
          duration_sec: splitTime,
          pace_sec_per_km: splitPace,
        });

        splitDistanceRef.current = 0;
        splitStartTimeRef.current = Date.now();
      } else {
        splitDistanceRef.current = currentSplitDistance;
      }

      // Determine GPS status
      let gpsStatus: 'searching' | 'locked' | 'weak' = 'locked';
      if (newPoint.accuracy && newPoint.accuracy > 20) {
        gpsStatus = 'weak';
      } else if (newPoint.accuracy && newPoint.accuracy > 10) {
        gpsStatus = 'searching';
      }

      return {
        ...prev,
        distance: newDistance,
        currentPace,
        averagePace,
        calories: Math.round(calories),
        elevationGain: Math.round(newElevationGain),
        points: [...prev.points, newPoint],
        splits: newSplits,
        gpsStatus,
      };
    });
  }, []);

  const start = useCallback(async () => {
    try {
      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission not granted');
      }

      // Reset state
      setState({
        status: 'running',
        elapsedTime: 0,
        distance: 0,
        currentPace: 0,
        averagePace: 0,
        calories: 0,
        elevationGain: 0,
        points: [],
        splits: [],
        gpsStatus: 'searching',
      });

      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;
      lastPointRef.current = null;
      splitDistanceRef.current = 0;
      splitStartTimeRef.current = Date.now();
      lastElevationRef.current = null;

      // Start location tracking
      isSubscribedRef.current = true;
      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Highest,
          timeInterval: 1000,
          distanceInterval: 5,
        },
        location => {
          // Only process if still subscribed
          if (!isSubscribedRef.current) return;

          const point: RunPoint = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: new Date().toISOString(),
            altitude: location.coords.altitude ?? null,
            accuracy: location.coords.accuracy ?? null,
            speed: location.coords.speed ?? null,
          };

          // Validate point
          const timeDiff = lastPointRef.current
            ? (new Date(point.timestamp).getTime() -
                new Date(lastPointRef.current.timestamp).getTime()) /
              1000
            : 1;

          if (isValidPoint(lastPointRef.current, point, timeDiff)) {
            updateMetrics(point);
            lastPointRef.current = point;
          }
        }
      );
    } catch (error) {
      console.error('Error starting workout:', error);
      throw error;
    }
  }, [updateMetrics]);

  const pause = useCallback(() => {
    if (state.status === 'running' && startTimeRef.current) {
      const pauseTime = Date.now();
      pausedTimeRef.current += pauseTime - startTimeRef.current;
      startTimeRef.current = null;

      // Stop location updates by setting flag first
      isSubscribedRef.current = false;

      // Safely remove location subscription
      if (locationSubscriptionRef.current) {
        try {
          const subscription = locationSubscriptionRef.current;
          if (subscription && typeof subscription.remove === 'function') {
            subscription.remove();
          }
        } catch (error) {
          console.warn('Could not remove location subscription:', error);
        } finally {
          locationSubscriptionRef.current = null;
        }
      }

      setState(prev => ({ ...prev, status: 'paused' }));
    }
  }, [state.status]);

  const resume = useCallback(async () => {
    if (state.status === 'paused') {
      startTimeRef.current = Date.now();
      setState(prev => ({ ...prev, status: 'running' }));

      // Restart location tracking
      try {
        isSubscribedRef.current = true;
        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Highest,
            timeInterval: 1000,
            distanceInterval: 5,
          },
          location => {
            // Only process if still subscribed
            if (!isSubscribedRef.current) return;

            const point: RunPoint = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              timestamp: new Date().toISOString(),
              altitude: location.coords.altitude ?? null,
              accuracy: location.coords.accuracy ?? null,
              speed: location.coords.speed ?? null,
            };

            const timeDiff = lastPointRef.current
              ? (new Date(point.timestamp).getTime() -
                  new Date(lastPointRef.current.timestamp).getTime()) /
                1000
              : 1;

            if (isValidPoint(lastPointRef.current, point, timeDiff)) {
              updateMetrics(point);
              lastPointRef.current = point;
            }
          }
        );
        locationSubscriptionRef.current = subscription;
      } catch (error) {
        console.error('Error resuming location tracking:', error);
        isSubscribedRef.current = false;
      }
    }
  }, [state.status, updateMetrics]);

  const end = useCallback(() => {
    // Stop location updates by setting flag first
    isSubscribedRef.current = false;

    // Safely remove location subscription
    if (locationSubscriptionRef.current) {
      try {
        const subscription = locationSubscriptionRef.current;
        if (subscription && typeof subscription.remove === 'function') {
          subscription.remove();
        }
      } catch (error) {
        console.warn('Could not remove location subscription:', error);
      } finally {
        locationSubscriptionRef.current = null;
      }
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setState(prev => ({ ...prev, status: 'completed' }));
  }, []);

  const cancel = useCallback(() => {
    // Stop location updates by setting flag first
    isSubscribedRef.current = false;

    // Safely remove location subscription
    if (locationSubscriptionRef.current) {
      try {
        const subscription = locationSubscriptionRef.current;
        if (subscription && typeof subscription.remove === 'function') {
          subscription.remove();
        }
      } catch (error) {
        console.warn('Could not remove location subscription:', error);
      } finally {
        locationSubscriptionRef.current = null;
      }
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setState({
      status: 'idle',
      elapsedTime: 0,
      distance: 0,
      currentPace: 0,
      averagePace: 0,
      calories: 0,
      elevationGain: 0,
      points: [],
      splits: [],
      gpsStatus: 'searching',
    });

    startTimeRef.current = null;
    pausedTimeRef.current = 0;
    lastPointRef.current = null;
    splitDistanceRef.current = 0;
    splitStartTimeRef.current = null;
    lastElevationRef.current = null;
  }, []);

  return (
    <WorkoutContext.Provider value={{ state, start, pause, resume, end, cancel }}>
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkout() {
  const context = useContext(WorkoutContext);
  if (context === undefined) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
}

