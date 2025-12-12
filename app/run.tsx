import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, Alert, Text, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useWorkout } from '@/contexts/workout-context';
import { runService } from '@/services/run-service';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';

function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatPace(paceSecPerKm: number): string {
  if (!paceSecPerKm || paceSecPerKm === 0 || !Number.isFinite(paceSecPerKm)) {
    return '0:00';
  }
  const minutes = Math.floor(paceSecPerKm / 60);
  const seconds = Math.floor(paceSecPerKm % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatDistance(meters: number): string {
  if (!meters || meters === 0) return '0.00';
  return (meters / 1000).toFixed(2);
}

export default function RunScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { state, start, pause, resume, end, cancel } = useWorkout();
  const [isSaving, setIsSaving] = useState(false);

  // Don't auto-start - wait for user to press START button

  async function handleStart() {
    try {
      await start();
    } catch (error) {
      Alert.alert('Error', 'Failed to start GPS tracking. Please check location permissions.');
      router.back();
    }
  }

  function handlePause() {
    pause();
  }

  function handleResume() {
    resume();
  }

  async function handleEnd() {
    if (state.status === 'idle' || state.points.length === 0) {
      cancel();
      router.back();
      return;
    }

    end();

    // Save run to Supabase
    if (user && state.points.length > 0) {
      setIsSaving(true);
      try {
        const startedAt = state.points[0].timestamp;
        const endedAt = new Date().toISOString();
        const durationSec = state.elapsedTime;
        const distanceMeters = state.distance;
        const avgPaceSecPerKm = state.averagePace;

        await runService.createRun({
          title: null,
          started_at: startedAt,
          ended_at: endedAt,
          duration_sec: durationSec,
          distance_meters: distanceMeters,
          avg_pace_sec_per_km: avgPaceSecPerKm,
          elevation_gain_meters: state.elevationGain,
          calories_estimate: Math.round(state.calories),
          perceived_effort: null,
          run_points: state.points.map((point, index) => ({
            sequence_index: index,
            timestamp: point.timestamp,
            latitude: point.latitude,
            longitude: point.longitude,
            altitude: point.altitude,
            accuracy: point.accuracy,
            speed: point.speed,
          })),
          run_splits: state.splits,
        });

        showToast('Run saved successfully!');
        router.replace('/(tabs)');
      } catch (error) {
        console.error('Error saving run:', error);
        Alert.alert('Error', 'Failed to save run. Please try again.');
      } finally {
        setIsSaving(false);
      }
    } else {
      router.replace('/(tabs)');
    }
  }

  function handleCancel() {
    // If run is in progress (running), navigate back but keep run going in background
    if (state.status === 'running') {
      router.replace('/(tabs)');
      return;
    }

    // If run is paused or ended, navigate back and hide run page
    if (state.status === 'paused' || state.status === 'completed') {
      router.replace('/(tabs)');
      return;
    }

    // If run hasn't started, show cancel confirmation
    if (state.status === 'idle') {
      Alert.alert('Cancel Run', 'Are you sure you want to cancel this run? All data will be lost.', [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => {
            cancel();
            router.replace('/(tabs)');
          },
        },
      ]);
    }
  }

  const isRunning = state.status === 'running';
  const isPaused = state.status === 'paused';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleCancel} style={styles.headerButton}>
          <IconSymbol name="xmark" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Timer */}
      <View style={styles.timerContainer}>
        <Text style={styles.timer}>
          {formatTime(state.elapsedTime)}
        </Text>
        <ThemedText style={styles.timerLabel} type="default">
          seconds
        </ThemedText>
      </View>

      {/* Metrics */}
      <View style={styles.metricsContainer}>
        <View style={styles.metric}>
          <ThemedText style={styles.metricValue} type="title">
            {formatDistance(state.distance)}
          </ThemedText>
          <ThemedText style={styles.metricLabel} type="default">
            KM
          </ThemedText>
        </View>
        <View style={styles.metric}>
          <ThemedText style={styles.metricValue} type="title">
            {formatPace(state.averagePace)}
          </ThemedText>
          <ThemedText style={styles.metricLabel} type="default">
            PACE(MIN/KM)
          </ThemedText>
        </View>
        <View style={styles.metric}>
          <ThemedText style={styles.metricValue} type="title">
            {state.calories.toFixed(1)}
          </ThemedText>
          <ThemedText style={styles.metricLabel} type="default">
            KCAL
          </ThemedText>
        </View>
      </View>

      {/* GPS Indicator */}
      <View style={styles.gpsContainer}>
        <View style={styles.gpsBadge}>
          <ThemedText style={styles.gpsText} type="defaultSemiBold">
            GPS
          </ThemedText>
          <View style={styles.gpsBars}>
            <View
              style={[
                styles.gpsBar,
                state.gpsStatus === 'locked' && styles.gpsBarActive,
                state.gpsStatus === 'weak' && styles.gpsBarWeak,
              ]}
            />
            <View
              style={[
                styles.gpsBar,
                styles.gpsBarMedium,
                state.gpsStatus === 'locked' && styles.gpsBarActive,
                state.gpsStatus === 'weak' && styles.gpsBarWeak,
              ]}
            />
            <View
              style={[
                styles.gpsBar,
                styles.gpsBarTall,
                state.gpsStatus === 'locked' && styles.gpsBarActive,
                state.gpsStatus === 'weak' && styles.gpsBarWeak,
              ]}
            />
          </View>
        </View>
      </View>

      {/* Action Button */}
      <View style={styles.buttonContainer}>
        {isRunning && (
          <Pressable style={styles.pauseButton} onPress={handlePause}>
            <ThemedText style={styles.pauseButtonText} type="defaultSemiBold">
              PAUSE
            </ThemedText>
          </Pressable>
        )}
        {isPaused && (
          <View style={styles.pausedButtons}>
            <Pressable style={styles.resumeButton} onPress={handleResume}>
              <ThemedText style={styles.resumeButtonText} type="defaultSemiBold">
                RESUME
              </ThemedText>
            </Pressable>
            <Pressable style={styles.endButton} onPress={handleEnd} disabled={isSaving}>
              <ThemedText style={styles.endButtonText} type="defaultSemiBold">
                {isSaving ? 'SAVING...' : 'END'}
              </ThemedText>
            </Pressable>
          </View>
        )}
        {state.status === 'idle' && (
          <Pressable style={styles.startButton} onPress={handleStart}>
            <ThemedText style={styles.startButtonText} type="defaultSemiBold">
              START
            </ThemedText>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0C1626',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  timer: {
    fontSize: Platform.OS === 'ios' ? 72 : 68,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    letterSpacing: Platform.OS === 'android' ? -2 : 0,
    lineHeight: Platform.OS === 'ios' ? 84 : 80,
    textAlign: 'center',
    ...(Platform.OS === 'android' && { includeFontPadding: false }),
  },
  timerLabel: {
    fontSize: 14,
    color: '#8CA0C2',
    marginTop: 8,
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: '#8CA0C2',
  },
  gpsContainer: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'flex-start',
    gap: 8,
  },
  gpsText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  gpsBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 16,
  },
  gpsBar: {
    width: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  gpsBarMedium: {
    height: 10,
  },
  gpsBarTall: {
    height: 14,
  },
  gpsBarActive: {
    backgroundColor: '#12E38C',
  },
  gpsBarWeak: {
    backgroundColor: '#FFA500',
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  startButton: {
    backgroundColor: '#FF3B30',
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pauseButton: {
    backgroundColor: '#FFA500',
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  pauseButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pausedButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  resumeButton: {
    flex: 1,
    backgroundColor: '#12E38C',
    borderRadius: 50,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
  endButton: {
    flex: 1,
    backgroundColor: '#FF3B30',
    borderRadius: 50,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
});

