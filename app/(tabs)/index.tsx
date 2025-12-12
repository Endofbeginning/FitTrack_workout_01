import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, View, Modal, Platform } from 'react-native';
import { Image } from 'expo-image';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/auth-context';
import { useWorkout } from '@/contexts/workout-context';
import { runService } from '@/services/run-service';
import type { Run } from '@/services/run-service';

interface WeeklySummary {
  distanceKm: number;
  totalCalories: number;
}

interface AllTimeSummary {
  totalKm: number;
  totalRuns: number;
  averageDistance: number;
}

interface RecentRun {
  id: string;
  title: string;
  distanceKm: number;
  durationMinutes: number;
  startedAt: string;
  imageUri?: string;
  imageSource?: any; // For local images using require()
}

function formatDistance(distanceKm: number) {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return '0.0 km';
  return `${distanceKm.toFixed(1)} km`;
}

function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatDuration(totalMinutes: number) {
  if (!Number.isFinite(totalMinutes) || totalMinutes < 0) return '--';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60)
    .toString()
    .padStart(2, '0');
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

const palette = {
  background: '#0C1626',
  card: '#121E33',
  start: '#12E38C',
  text: '#E6ECF5',
  muted: '#8CA0C2',
  purple: '#5B189E',
  darkNavy: '#0C1626',
};

export function HomeScreen() {
  const { user } = useAuth();
  const { state: workoutState } = useWorkout();
  const router = useRouter();
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary>({
    distanceKm: 0,
    totalCalories: 0,
  });
  const [allTimeSummary, setAllTimeSummary] = useState<AllTimeSummary>({
    totalKm: 0,
    totalRuns: 0,
    averageDistance: 0,
  });
  const [recentRuns, setRecentRuns] = useState<RecentRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllData();
  }, [user]);

  // Reload data when run is completed (not during active run)
  useEffect(() => {
    if (workoutState.status === 'completed') {
      loadAllData();
    }
  }, [workoutState.status]);

  // Check location permission on first load
  const checkLocationPermission = useCallback(async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        // Show permission screen if not granted
        router.push('/location-permission');
      }
    } catch (error) {
      console.error('Error checking location permission:', error);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      // Check location permission when screen comes into focus (only once)
      if (user) {
        checkLocationPermission();
      }
    }, [user, checkLocationPermission])
  );

  const loadAllData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      // Fetch all runs for the user
      const { data: allRuns, error: allRunsError } = await runService.getRunsForUser(100);

      if (allRunsError) {
        console.error('Error loading runs:', allRunsError);
        setLoading(false);
        return;
      }

      // Calculate start and end of current week (Monday to Sunday)
      const now = new Date();
      const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Convert to Monday = 0

      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - daysFromMonday);
      startOfWeek.setHours(0, 0, 0, 0);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      // Filter runs for this week
      const weeklyRuns = allRuns.filter(run => {
        const runDate = new Date(run.started_at);
        return runDate >= startOfWeek && runDate <= endOfWeek;
      });

      // Calculate weekly stats
      const weeklyDistanceMeters = weeklyRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
      const weeklyDistanceKm = weeklyDistanceMeters / 1000;
      const weeklyCalories = weeklyRuns.reduce((sum, run) => sum + Number(run.calories_estimate || 0), 0);

      setWeeklySummary({
        distanceKm: weeklyDistanceKm,
        totalCalories: Math.round(weeklyCalories),
      });

      // Calculate all-time stats
      const totalDistanceMeters = allRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
      const totalDistanceKm = totalDistanceMeters / 1000;
      const totalRuns = allRuns.length;
      const averageDistance = totalRuns > 0 ? totalDistanceKm / totalRuns : 0;

      setAllTimeSummary({
        totalKm: totalDistanceKm,
        totalRuns,
        averageDistance,
      });

      // Function to categorize run based on distance and pace
      function categorizeRun(run: Run): 'Tempo Run' | 'Easy Run' | 'Long Run' {
        // If title exists and matches a category, use it
        const title = run.title?.toLowerCase() || '';
        if (title.includes('tempo')) return 'Tempo Run';
        if (title.includes('easy')) return 'Easy Run';
        if (title.includes('long')) return 'Long Run';

        // Categorize based on distance
        const distanceKm = Number(run.distance_meters) / 1000;
        
        // Long Run: 10km or more
        if (distanceKm >= 10) {
          return 'Long Run';
        }
        
        // Tempo Run: 5-10km (moderate distance, typically faster pace)
        if (distanceKm >= 5 && distanceKm < 10) {
          return 'Tempo Run';
        }
        
        // Easy Run: Less than 5km or default
        return 'Easy Run';
      }

      // Get image source based on category
      function getImageSource(category: 'Tempo Run' | 'Easy Run' | 'Long Run') {
        switch (category) {
          case 'Tempo Run':
            return require('@/assets/images/tempo-run.jpg');
          case 'Easy Run':
            return require('@/assets/images/easy-run.jpg');
          case 'Long Run':
            return require('@/assets/images/long-run.jpg');
        }
      }

      // Format date for display
      function formatRunDate(runDate: Date): string {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (runDate >= today) {
          return 'Today';
        } else if (runDate >= yesterday) {
          return 'Yesterday';
        } else {
          const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          return dayNames[runDate.getDay()];
        }
      }

      // Always show 3 cards in fixed order: Tempo Run, Easy Run, Long Run
      const runTypes: ('Tempo Run' | 'Easy Run' | 'Long Run')[] = ['Tempo Run', 'Easy Run', 'Long Run'];
      const imageSources = [
        require('@/assets/images/tempo-run.jpg'),
        require('@/assets/images/easy-run.jpg'),
        require('@/assets/images/long-run.jpg'),
      ];

      // For each card type, find the most recent run of that type
      const recentRunsData: RecentRun[] = runTypes.map((runType, index) => {
        // Find all runs of this type
        const runsOfThisType = allRuns
          .filter(run => categorizeRun(run) === runType)
          .sort((a, b) => {
            // Sort by date, most recent first
            return new Date(b.started_at).getTime() - new Date(a.started_at).getTime();
          });

        // If we have a run of this type, use the most recent one
        if (runsOfThisType.length > 0) {
          const mostRecentRun = runsOfThisType[0];
          const runDate = new Date(mostRecentRun.started_at);
          
          return {
            id: mostRecentRun.id,
            title: runType, // Always use the fixed title
            distanceKm: Number(mostRecentRun.distance_meters) / 1000,
            durationMinutes: Math.floor(Number(mostRecentRun.duration_sec) / 60),
            startedAt: formatRunDate(runDate),
            imageSource: imageSources[index],
          };
        }

        // If no run of this type exists, show placeholder
        return {
          id: `placeholder-${index}`,
          title: runType, // Always use the fixed title
          distanceKm: 0,
          durationMinutes: 0,
          startedAt: 'none',
          imageSource: imageSources[index],
        };
      });

      setRecentRuns(recentRunsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText type="title">FitTrack</ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Your journey continues
          </ThemedText>
        </View>

        <Pressable style={styles.startCard} onPress={() => router.push('/run')}>
          <View style={styles.startIcon}>
            <IconSymbol name="play.fill" size={24} color={palette.darkNavy} />
          </View>
          <ThemedText type="title" style={styles.startText}>
            Start Run
          </ThemedText>
        </Pressable>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">This Week</ThemedText>
        </View>
        <View style={styles.row}>
          <StatCard label="Distance" value={formatDistance(weeklySummary.distanceKm)} icon="chart.bar.fill" iconColor="#60A5FA" />
          <StatCard label="Calories" value={`${weeklySummary.totalCalories}`} icon="flame.fill" iconColor="#F97316" />
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">All Time</ThemedText>
        </View>
        <ThemedView style={styles.allTimeCard}>
          <View style={styles.allTimeHeader}>
            <ThemedText style={styles.allTimeValue} type="title">
              {allTimeSummary.totalKm.toFixed(1)}
            </ThemedText>
            <IconSymbol name="medal.fill" size={24} color="#FFCC4D" />
          </View>
          <ThemedText type="default" style={styles.muted}>
            Total Kilometers
          </ThemedText>
          <View style={styles.divider} />
          <View style={styles.allTimeRow}>
            <View style={styles.allTimeMetric}>
              <ThemedText style={styles.allTimeSmallValue} type="title">
                {allTimeSummary.totalRuns}
              </ThemedText>
              <ThemedText type="default" style={styles.muted}>
                Total Runs
              </ThemedText>
            </View>
            <View style={styles.allTimeMetric}>
              <ThemedText style={styles.allTimeSmallValue} type="title">
                {allTimeSummary.averageDistance.toFixed(1)}
              </ThemedText>
              <ThemedText type="default" style={styles.muted}>
                Avg Distance
              </ThemedText>
            </View>
          </View>
        </ThemedView>

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">Recent runs</ThemedText>
        </View>
        <View style={styles.list}>
          {recentRuns.map(run => (
            <RunCard key={run.id} run={run} />
          ))}
        </View>
      </ScrollView>

      {/* Floating Timer Widget - shows when run is active */}
      {workoutState.status === 'running' && (
        <Pressable
          style={styles.floatingTimer}
          onPress={() => router.push('/run')}
          accessibilityRole="button">
          <View style={styles.floatingTimerContent}>
            <IconSymbol name="play.fill" size={16} color="#FFFFFF" />
            <ThemedText style={styles.floatingTimerText} type="defaultSemiBold">
              {formatTime(workoutState.elapsedTime)}
            </ThemedText>
          </View>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  iconColor?: string;
}

function StatCard({ label, value, icon, iconColor = '#BFC9D9' }: StatCardProps) {
  return (
    <ThemedView style={styles.statCard} accessibilityRole="summary">
      <View style={styles.statLabelRow}>
        <IconSymbol name={icon} size={18} color={iconColor} />
        <ThemedText type="default" style={styles.muted}>
          {label}
        </ThemedText>
      </View>
      <ThemedText style={styles.statValue} type="title">
        {value}
      </ThemedText>
    </ThemedView>
  );
}

interface RunCardProps {
  run: RecentRun;
}

// Run type definitions
const runTypeDefinitions: Record<string, string> = {
  'Tempo Run': 'A moderate to hard effort run, typically 5-10km at a challenging but sustainable pace. Improves lactate threshold and running economy.',
  'Easy Run': 'A comfortable, conversational pace run. Usually shorter distances at low intensity. Builds aerobic base and aids recovery.',
  'Long Run': 'Extended distance run, typically 10km or more at a comfortable pace. Builds endurance and mental toughness.',
};

function RunCard({ run }: RunCardProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  // Support both local images (require) and remote URLs
  const imageSource = run.imageSource || (run.imageUri ? { uri: run.imageUri } : null);

  if (!imageSource) {
    return null;
  }

  // Check if this is a placeholder run
  const isPlaceholder = run.id.startsWith('placeholder-');

  // Format display values
  const displayTitle = run.title || 'Run';
  const displayDate = isPlaceholder ? 'none' : run.startedAt;
  const displayDistance = isPlaceholder ? '0.0 km' : `${run.distanceKm.toFixed(1)} km`;
  const displayDuration = isPlaceholder ? '00m' : formatDuration(run.durationMinutes);

  const definition = runTypeDefinitions[displayTitle] || '';

  function handleTitlePress(event: any) {
    if (!definition) return;
    
    // Get position for tooltip
    if (event?.nativeEvent) {
      setTooltipPosition({
        x: event.nativeEvent.pageX || 0,
        y: event.nativeEvent.pageY || 0,
      });
    }
    setShowTooltip(true);
  }

  function handleTitleHoverIn() {
    if (!definition) return;
    setShowTooltip(true);
  }

  function handleTitleHoverOut() {
    setShowTooltip(false);
  }

  return (
    <>
      <Pressable
        style={styles.runCardContainer}
        accessibilityRole="button"
        onPress={() => {
          // Navigate to run detail (disabled for placeholders)
          if (isPlaceholder) return;
        }}
        disabled={isPlaceholder}>
        <View style={styles.runCardBackground}>
          <Image
            source={imageSource}
            style={styles.runCardImage}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            priority="high"
            recyclingKey={run.id}
          />
          <View style={styles.runCardOverlay}>
            <View style={styles.runCardText}>
              <Pressable
                onPress={handleTitlePress}
                onHoverIn={Platform.OS === 'web' ? handleTitleHoverIn : undefined}
                onHoverOut={Platform.OS === 'web' ? handleTitleHoverOut : undefined}
                style={styles.titlePressable}>
                <ThemedText style={styles.runCardTitle} type="defaultSemiBold">
                  {displayTitle}
                  {definition && (
                    <ThemedText style={styles.infoIcon} type="default">
                      {' ℹ️'}
                    </ThemedText>
                  )}
                </ThemedText>
              </Pressable>
              <ThemedText style={styles.runCardMeta} type="default">
                {displayDate} • {displayDistance} • {displayDuration}
              </ThemedText>
            </View>
          </View>
        </View>
      </Pressable>

      {/* Tooltip Modal */}
      {definition && (
        <Modal
          visible={showTooltip}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowTooltip(false)}>
          <Pressable style={styles.tooltipOverlay} onPress={() => setShowTooltip(false)}>
            <View style={styles.tooltipContainer}>
              <View style={styles.tooltip}>
                <ThemedText style={styles.tooltipTitle} type="defaultSemiBold">
                  {displayTitle}
                </ThemedText>
                <ThemedText style={styles.tooltipText} type="default">
                  {definition}
                </ThemedText>
                <Pressable
                  style={styles.tooltipCloseButton}
                  onPress={() => setShowTooltip(false)}>
                  <ThemedText style={styles.tooltipCloseText} type="defaultSemiBold">
                    Close
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: {
    padding: 20,
    gap: 20,
  },
  header: { gap: 4 },
  subtitle: { color: palette.muted },
  startCard: {
    backgroundColor: palette.start,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  startIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#10D17F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: {
    color: palette.darkNavy,
    fontWeight: '700',
  },
  muted: { color: palette.muted },
  sectionHeader: { marginTop: 4 },
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: palette.card,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statValue: { color: palette.text },
  allTimeCard: {
    backgroundColor: palette.purple,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  allTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  allTimeValue: { fontSize: 44, color: '#F8F1FF' },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  allTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 24,
  },
  allTimeMetric: { gap: 4 },
  allTimeSmallValue: { color: '#F8F1FF' },
  list: { gap: 12 },
  runCardContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    height: 220,
  },
  runCardBackground: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  runCardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    borderRadius: 18,
  },
  runCardOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 18,
    padding: 16,
    justifyContent: 'flex-start',
  },
  runCardText: {
    gap: 6,
  },
  runCardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  runCardMeta: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
  },
  titlePressable: {
    alignSelf: 'flex-start',
  },
  infoIcon: {
    fontSize: 14,
    opacity: 0.8,
  },
  tooltipOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tooltipContainer: {
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
  },
  tooltip: {
    backgroundColor: '#121E33',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    gap: 12,
  },
  tooltipTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  tooltipText: {
    color: '#E6ECF5',
    fontSize: 14,
    lineHeight: 20,
  },
  tooltipCloseButton: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#12E38C',
    borderRadius: 8,
    alignSelf: 'flex-end',
  },
  tooltipCloseText: {
    color: '#0C1626',
    fontSize: 14,
    fontWeight: '600',
  },
  floatingTimer: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: '#12E38C',
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  floatingTimerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingTimerText: {
    color: '#0C1626',
    fontSize: 16,
    fontWeight: '700',
  },
});
