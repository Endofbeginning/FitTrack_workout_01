import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, View, Dimensions } from 'react-native';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useFocusEffect } from 'expo-router';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/auth-context';
import { runService } from '@/services/run-service';
import type { Run } from '@/services/run-service';

type TimeRange = 'week' | 'month';

interface WeeklyData {
  weekStart: Date;
  distanceKm: number;
  timeMinutes: number;
  averagePace: number; // seconds per km
}

interface DailyData {
  dayLabel: string; // "Sun", "Mon", etc.
  dayIndex: number; // 0 = Sunday, 1 = Monday, etc.
  distanceKm: number;
  date: Date;
}

interface DailyPaceData {
  dayLabel: string; // "Sun", "Mon", etc.
  dayIndex: number; // 0 = Sunday, 1 = Monday, etc.
  averagePace: number; // seconds per km
  date: Date;
}

interface MonthlyPaceData {
  monthStart: Date;
  averagePace: number; // seconds per km
}

interface DailyHeartHealthData {
  dayLabel: string; // "Sun", "Mon", etc.
  dayIndex: number; // 0 = Sunday, 1 = Monday, etc.
  averageValue: number; // 0-100
  date: Date;
}

interface MonthlyHeartHealthData {
  monthStart: Date;
  averageValue: number; // 0-100
}

interface DailyActivity {
  dayIndex: number; // 0 = Sunday, 1 = Monday, etc.
  hasRun: boolean;
}

const screenWidth = Dimensions.get('window').width;

export default function AnalysisScreen() {
  const { user } = useAuth();
  const [weeklyMileageTimeRange, setWeeklyMileageTimeRange] = useState<TimeRange>('week');
  const [paceTrendsTimeRange, setPaceTrendsTimeRange] = useState<TimeRange>('week');
  const [heartHealthTimeRange, setHeartHealthTimeRange] = useState<TimeRange>('week');
  const [loading, setLoading] = useState(true);
  const [weeklyActivity, setWeeklyActivity] = useState({
    totalKm: 0,
    averageKm: 0,
    daysActive: [false, false, false, false, false, false, false] as boolean[],
    progress: 0,
  });
  const [weeklyMileageData, setWeeklyMileageData] = useState<WeeklyData[]>([]);
  const [dailyMileageData, setDailyMileageData] = useState<DailyData[]>([]);
  const [dailyPaceData, setDailyPaceData] = useState<DailyPaceData[]>([]);
  const [monthlyPaceData, setMonthlyPaceData] = useState<MonthlyPaceData[]>([]);
  const [dailyHeartHealthData, setDailyHeartHealthData] = useState<DailyHeartHealthData[]>([]);
  const [monthlyHeartHealthData, setMonthlyHeartHealthData] = useState<MonthlyHeartHealthData[]>([]);

  const loadAnalysisData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: allRuns, error } = await runService.getRunsForUser(200);

      if (error) {
        console.error('Error loading runs:', error);
        setLoading(false);
        return;
      }

      // Calculate current week activity
      const now = new Date();
      const dayOfWeek = now.getDay();
      const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - daysFromMonday);
      startOfWeek.setHours(0, 0, 0, 0);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const currentWeekRuns = allRuns.filter(run => {
        const runDate = new Date(run.started_at);
        return runDate >= startOfWeek && runDate <= endOfWeek;
      });

      // Calculate days active (Sunday = 0, Monday = 1, etc.)
      const daysActive: boolean[] = [false, false, false, false, false, false, false];
      currentWeekRuns.forEach(run => {
        const runDate = new Date(run.started_at);
        const dayIndex = runDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
        daysActive[dayIndex] = true;
      });

      const weeklyDistanceMeters = currentWeekRuns.reduce(
        (sum, run) => sum + Number(run.distance_meters || 0),
        0
      );
      const weeklyDistanceKm = weeklyDistanceMeters / 1000;
      const averageKm = currentWeekRuns.length > 0 ? weeklyDistanceKm / currentWeekRuns.length : 0;
      const activeDaysCount = daysActive.filter(Boolean).length;
      const progress = Math.round((activeDaysCount / 7) * 100);

      setWeeklyActivity({
        totalKm: weeklyDistanceKm,
        averageKm,
        daysActive,
        progress,
      });

      // Calculate weekly/monthly mileage data for charts
      if (weeklyMileageTimeRange === 'week') {
        // Calculate daily data for current week
        const dailyData: DailyData[] = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Calculate start and end of current week (Monday to Sunday)
        const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - daysFromMonday);
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        // Process each day of the week
        for (let i = 0; i < 7; i++) {
          const dayStart = new Date(weekStart);
          dayStart.setDate(weekStart.getDate() + i);
          dayStart.setHours(0, 0, 0, 0);
          
          const dayEnd = new Date(dayStart);
          dayEnd.setHours(23, 59, 59, 999);
          
          const dayRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= dayStart && runDate <= dayEnd;
          });
          
          const distanceMeters = dayRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
          const distanceKm = distanceMeters / 1000;
          
          const dayIndex = dayStart.getDay();
          dailyData.push({
            dayLabel: dayNames[dayIndex],
            dayIndex,
            distanceKm,
            date: dayStart,
          });
        }
        
        setDailyMileageData(dailyData);
        setWeeklyMileageData([]); // Clear weekly data
      } else {
        // Calculate monthly data for last 6 months
        const weeksData: WeeklyData[] = [];
        const periods = 6; // 6 months

        // Calculate dates going back 6 months from current date
        for (let i = periods - 1; i >= 0; i--) {
          const periodStart = new Date(now);
          periodStart.setMonth(now.getMonth() - i);
          periodStart.setDate(1); // First day of month
          periodStart.setHours(0, 0, 0, 0);

          const periodEnd = new Date(periodStart);
          periodEnd.setMonth(periodStart.getMonth() + 1);
          periodEnd.setDate(0); // Last day of month
          periodEnd.setHours(23, 59, 59, 999);

          const periodRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= periodStart && runDate <= periodEnd;
          });

          const distanceMeters = periodRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
          const distanceKm = distanceMeters / 1000;
          const timeMinutes = periodRuns.reduce((sum, run) => sum + Math.floor(Number(run.duration_sec) / 60), 0);

          // Calculate average pace
          let averagePace = 0;
          if (periodRuns.length > 0 && distanceMeters > 0) {
            const totalTimeSec = periodRuns.reduce((sum, run) => sum + Number(run.duration_sec), 0);
            averagePace = (totalTimeSec / distanceMeters) * 1000; // seconds per km
          }

          weeksData.push({
            weekStart: periodStart,
            distanceKm,
            timeMinutes,
            averagePace,
          });
        }

        setWeeklyMileageData(weeksData);
        setDailyMileageData([]); // Clear daily data
      }

      // Calculate pace trends data
      if (paceTrendsTimeRange === 'week') {
        // Calculate daily average pace for current week
        const dailyPace: DailyPaceData[] = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Calculate start and end of current week (Monday to Sunday)
        const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - daysFromMonday);
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        // Process each day of the week
        for (let i = 0; i < 7; i++) {
          const dayStart = new Date(weekStart);
          dayStart.setDate(weekStart.getDate() + i);
          dayStart.setHours(0, 0, 0, 0);
          
          const dayEnd = new Date(dayStart);
          dayEnd.setHours(23, 59, 59, 999);
          
          const dayRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= dayStart && runDate <= dayEnd;
          });
          
          // Calculate average pace for the day
          let averagePace = 0;
          if (dayRuns.length > 0) {
            const totalDistance = dayRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
            const totalTime = dayRuns.reduce((sum, run) => sum + Number(run.duration_sec || 0), 0);
            if (totalDistance > 0) {
              averagePace = (totalTime / totalDistance) * 1000; // seconds per km
            }
          }
          
          const dayIndex = dayStart.getDay();
          dailyPace.push({
            dayLabel: dayNames[dayIndex],
            dayIndex,
            averagePace,
            date: dayStart,
          });
        }
        
        setDailyPaceData(dailyPace);
        setMonthlyPaceData([]); // Clear monthly data
      } else {
        // Calculate monthly average pace for last 6 months
        const monthlyPace: MonthlyPaceData[] = [];
        const periods = 6; // 6 months

        // Calculate dates going back 6 months from current date
        for (let i = periods - 1; i >= 0; i--) {
          const periodStart = new Date(now);
          periodStart.setMonth(now.getMonth() - i);
          periodStart.setDate(1); // First day of month
          periodStart.setHours(0, 0, 0, 0);

          const periodEnd = new Date(periodStart);
          periodEnd.setMonth(periodStart.getMonth() + 1);
          periodEnd.setDate(0); // Last day of month
          periodEnd.setHours(23, 59, 59, 999);

          const periodRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= periodStart && runDate <= periodEnd;
          });

          // Calculate average pace for the month
          let averagePace = 0;
          if (periodRuns.length > 0) {
            const totalDistance = periodRuns.reduce((sum, run) => sum + Number(run.distance_meters || 0), 0);
            const totalTime = periodRuns.reduce((sum, run) => sum + Number(run.duration_sec || 0), 0);
            if (totalDistance > 0) {
              averagePace = (totalTime / totalDistance) * 1000; // seconds per km
            }
          }

          monthlyPace.push({
            monthStart: periodStart,
            averagePace,
          });
        }

        setMonthlyPaceData(monthlyPace);
        setDailyPaceData([]); // Clear daily data
      }

      // Calculate heart health (derived from pace - faster pace = higher intensity)
      // Using a simple formula: heart health score based on pace zones
      function calculateHeartHealthScore(pace: number): number {
        // Convert pace to heart health score (0-100)
        // Slower pace (higher sec/km) = lower intensity = lower score
        // Faster pace (lower sec/km) = higher intensity = higher score
        // Assuming 3:00 min/km (180 sec/km) = 100, 8:00 min/km (480 sec/km) = 0
        const minPace = 180; // 3:00 min/km
        const maxPace = 480; // 8:00 min/km
        return Math.max(0, Math.min(100, ((maxPace - pace) / (maxPace - minPace)) * 100));
      }

      if (heartHealthTimeRange === 'week') {
        // Calculate daily average heart health for current week
        const dailyHeartHealth: DailyHeartHealthData[] = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Calculate start and end of current week (Monday to Sunday)
        const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - daysFromMonday);
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        // Process each day of the week
        for (let i = 0; i < 7; i++) {
          const dayStart = new Date(weekStart);
          dayStart.setDate(weekStart.getDate() + i);
          dayStart.setHours(0, 0, 0, 0);
          
          const dayEnd = new Date(dayStart);
          dayEnd.setHours(23, 59, 59, 999);
          
          const dayRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= dayStart && runDate <= dayEnd;
          });
          
          // Calculate average heart health score for the day
          let averageValue = 0;
          if (dayRuns.length > 0) {
            const scores = dayRuns.map(run => {
              const pace = Number(run.avg_pace_sec_per_km) || 0;
              return calculateHeartHealthScore(pace);
            });
            averageValue = scores.reduce((sum, score) => sum + score, 0) / scores.length;
          }
          
          const dayIndex = dayStart.getDay();
          dailyHeartHealth.push({
            dayLabel: dayNames[dayIndex],
            dayIndex,
            averageValue: Math.round(averageValue),
            date: dayStart,
          });
        }
        
        setDailyHeartHealthData(dailyHeartHealth);
        setMonthlyHeartHealthData([]); // Clear monthly data
      } else {
        // Calculate monthly average heart health for last 6 months
        const monthlyHeartHealth: MonthlyHeartHealthData[] = [];
        const periods = 6; // 6 months

        // Calculate dates going back 6 months from current date
        for (let i = periods - 1; i >= 0; i--) {
          const periodStart = new Date(now);
          periodStart.setMonth(now.getMonth() - i);
          periodStart.setDate(1); // First day of month
          periodStart.setHours(0, 0, 0, 0);

          const periodEnd = new Date(periodStart);
          periodEnd.setMonth(periodStart.getMonth() + 1);
          periodEnd.setDate(0); // Last day of month
          periodEnd.setHours(23, 59, 59, 999);

          const periodRuns = allRuns.filter(run => {
            const runDate = new Date(run.started_at);
            return runDate >= periodStart && runDate <= periodEnd;
          });

          // Calculate average heart health score for the month
          let averageValue = 0;
          if (periodRuns.length > 0) {
            const scores = periodRuns.map(run => {
              const pace = Number(run.avg_pace_sec_per_km) || 0;
              return calculateHeartHealthScore(pace);
            });
            averageValue = scores.reduce((sum, score) => sum + score, 0) / scores.length;
          }

          monthlyHeartHealth.push({
            monthStart: periodStart,
            averageValue: Math.round(averageValue),
          });
        }

        setMonthlyHeartHealthData(monthlyHeartHealth);
        setDailyHeartHealthData([]); // Clear daily data
      }
    } catch (error) {
      console.error('Error loading analysis data:', error);
    } finally {
      setLoading(false);
    }
  }, [user, weeklyMileageTimeRange, paceTrendsTimeRange, heartHealthTimeRange]);

  useFocusEffect(
    useCallback(() => {
      loadAnalysisData();
    }, [loadAnalysisData])
  );

  useEffect(() => {
    loadAnalysisData();
  }, [weeklyMileageTimeRange, paceTrendsTimeRange, heartHealthTimeRange]);

  // Format date range for display
  const dateRange = useMemo(() => {
    if (weeklyMileageTimeRange === 'week') {
      if (dailyMileageData.length === 0) return '';
      const first = dailyMileageData[0].date;
      const last = dailyMileageData[dailyMileageData.length - 1].date;
      return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      if (weeklyMileageData.length === 0) return '';
      const first = weeklyMileageData[0].weekStart;
      const last = weeklyMileageData[weeklyMileageData.length - 1].weekStart;
      return `${first.toLocaleDateString('en-US', { month: 'short' })} - ${last.toLocaleDateString('en-US', { month: 'short' })}`;
    }
  }, [dailyMileageData, weeklyMileageData, weeklyMileageTimeRange]);

  // Helper function to format distance values for chart display
  function formatChartDistance(km: number): number {
    if (km === 0 || km < 0.001) return 0;
    // Round to 2 decimal places
    const rounded = Math.round(km * 100) / 100;
    return rounded;
  }

  // Chart configuration
  const chartConfig = {
    backgroundColor: '#1A2332',
    backgroundGradientFrom: '#1A2332',
    backgroundGradientTo: '#1A2332',
    decimalPlaces: 2,
    color: (opacity = 1) => `rgba(18, 227, 140, ${opacity})`, // Green accent
    labelColor: (opacity = 1) => `rgba(140, 160, 194, ${opacity})`, // Muted text
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: '#12E38C',
    },
    propsForBackgroundLines: {
      strokeDasharray: '', // solid lines
      stroke: 'rgba(140, 160, 194, 0.2)',
      strokeWidth: 1,
    },
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Analysis
          </ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Track your progress
          </ThemedText>
        </View>

        {/* Weekly Activity Summary Card */}
        <ThemedView style={styles.activityCard}>
          <View style={styles.activityHeader}>
            <ThemedText style={styles.progressPercent}>{weeklyActivity.progress}%</ThemedText>
          </View>

          {/* Days of Week */}
          <View style={styles.daysContainer}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
              <View key={index} style={styles.dayColumn}>
                <ThemedText style={styles.dayLabel}>{day}</ThemedText>
                <View
                  style={[
                    styles.progressBar,
                    weeklyActivity.daysActive[index] ? styles.progressBarActive : styles.progressBarInactive,
                  ]}
                />
              </View>
            ))}
          </View>

          {/* Summary Stats */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <ThemedText style={styles.summaryLabel}>Total</ThemedText>
              <ThemedText style={styles.summaryValue}>{weeklyActivity.totalKm.toFixed(2)} km</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <ThemedText style={styles.summaryLabel}>Average</ThemedText>
              <ThemedText style={styles.summaryValue}>{weeklyActivity.averageKm.toFixed(2)} km</ThemedText>
            </View>
          </View>
        </ThemedView>

        {/* Weekly Mileage Chart */}
        <ThemedView style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <ThemedText style={styles.chartTitle}>Weekly Mileage</ThemedText>
            <View style={styles.timeRangeToggle}>
              <Pressable
                style={[styles.timeRangeButton, weeklyMileageTimeRange === 'week' && styles.timeRangeButtonActive]}
                onPress={() => setWeeklyMileageTimeRange('week')}>
                <ThemedText style={[styles.timeRangeText, weeklyMileageTimeRange === 'week' && styles.timeRangeTextActive]}>
                  Week
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.timeRangeButton, weeklyMileageTimeRange === 'month' && styles.timeRangeButtonActive]}
                onPress={() => setWeeklyMileageTimeRange('month')}>
                <ThemedText style={[styles.timeRangeText, weeklyMileageTimeRange === 'month' && styles.timeRangeTextActive]}>
                  Month
                </ThemedText>
              </Pressable>
            </View>
          </View>

          {dateRange && <ThemedText style={styles.dateRange}>{dateRange}</ThemedText>}

          {weeklyMileageTimeRange === 'week' ? (
            dailyMileageData.length > 0 ? (
              <BarChart
                data={{
                  labels: dailyMileageData.map(d => d.dayLabel),
                  datasets: [
                    {
                      data: dailyMileageData.map(d => formatChartDistance(d.distanceKm)),
                    },
                  ],
                }}
                width={screenWidth - 80}
                height={220}
                yAxisLabel=""
                yAxisSuffix=" km"
                chartConfig={chartConfig}
                showValuesOnTopOfBars
                fromZero
                style={styles.chart}
              />
            ) : (
              <View style={styles.chartPlaceholder}>
                <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
              </View>
            )
          ) : weeklyMileageData.length > 0 ? (
            <BarChart
              data={{
                labels: weeklyMileageData.map((_, index) => {
                  return weeklyMileageData[index].weekStart.toLocaleDateString('en-US', { month: 'short' });
                }),
                datasets: [
                  {
                    data: weeklyMileageData.map(w => formatChartDistance(w.distanceKm)),
                  },
                ],
              }}
              width={screenWidth - 80}
              height={220}
              yAxisLabel=""
              yAxisSuffix=" km"
              chartConfig={chartConfig}
              showValuesOnTopOfBars
              fromZero
              style={styles.chart}
            />
          ) : (
            <View style={styles.chartPlaceholder}>
              <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
            </View>
          )}
        </ThemedView>

        {/* Pace Trends Chart */}
        <ThemedView style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <ThemedText style={styles.chartTitle}>Pace Trends</ThemedText>
            <View style={styles.timeRangeToggle}>
              <Pressable
                style={[styles.timeRangeButton, paceTrendsTimeRange === 'week' && styles.timeRangeButtonActive]}
                onPress={() => setPaceTrendsTimeRange('week')}>
                <ThemedText style={[styles.timeRangeText, paceTrendsTimeRange === 'week' && styles.timeRangeTextActive]}>
                  Week
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.timeRangeButton, paceTrendsTimeRange === 'month' && styles.timeRangeButtonActive]}
                onPress={() => setPaceTrendsTimeRange('month')}>
                <ThemedText style={[styles.timeRangeText, paceTrendsTimeRange === 'month' && styles.timeRangeTextActive]}>
                  Month
                </ThemedText>
              </Pressable>
            </View>
          </View>

          {paceTrendsTimeRange === 'week' ? (
            dailyPaceData.length > 0 ? (
              <LineChart
                data={{
                  labels: dailyPaceData.map(d => d.dayLabel),
                  datasets: [
                    {
                      data: dailyPaceData.map(d => {
                        // Convert seconds per km to minutes per km for display
                        return d.averagePace / 60;
                      }),
                      color: (opacity = 1) => `rgba(18, 227, 140, ${opacity})`,
                      strokeWidth: 2,
                    },
                  ],
                }}
                width={screenWidth - 80}
                height={220}
                yAxisLabel=""
                yAxisSuffix=" min/km"
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
              />
            ) : (
              <View style={styles.chartPlaceholder}>
                <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
              </View>
            )
          ) : monthlyPaceData.length > 0 ? (
            <LineChart
              data={{
                labels: monthlyPaceData.map(d => d.monthStart.toLocaleDateString('en-US', { month: 'short' })),
                datasets: [
                  {
                    data: monthlyPaceData.map(d => {
                      // Convert seconds per km to minutes per km for display
                      return d.averagePace / 60;
                    }),
                    color: (opacity = 1) => `rgba(18, 227, 140, ${opacity})`,
                    strokeWidth: 2,
                  },
                ],
              }}
              width={screenWidth - 80}
              height={220}
              yAxisLabel=""
              yAxisSuffix=" min/km"
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          ) : (
            <View style={styles.chartPlaceholder}>
              <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
            </View>
          )}
        </ThemedView>

        {/* Heart Health Section */}
        <View style={styles.sectionHeader}>
          <ThemedText type="title" style={styles.sectionTitle}>
            HEART HEALTH
          </ThemedText>
          <View style={styles.timeRangeToggle}>
            <Pressable
              style={[styles.timeRangeButton, heartHealthTimeRange === 'week' && styles.timeRangeButtonActive]}
              onPress={() => setHeartHealthTimeRange('week')}>
              <ThemedText style={[styles.timeRangeText, heartHealthTimeRange === 'week' && styles.timeRangeTextActive]}>
                Week
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.timeRangeButton, heartHealthTimeRange === 'month' && styles.timeRangeButtonActive]}
              onPress={() => setHeartHealthTimeRange('month')}>
              <ThemedText style={[styles.timeRangeText, heartHealthTimeRange === 'month' && styles.timeRangeTextActive]}>
                Month
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <ThemedView style={styles.chartCard}>
          {heartHealthTimeRange === 'week' ? (
            dailyHeartHealthData.length > 0 ? (
              <LineChart
                data={{
                  labels: dailyHeartHealthData.map(d => d.dayLabel),
                  datasets: [
                    {
                      data: dailyHeartHealthData.map(d => d.averageValue),
                      color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`, // Red for heart health
                      strokeWidth: 2,
                    },
                  ],
                }}
                width={screenWidth - 80}
                height={220}
                yAxisLabel=""
                yAxisSuffix="%"
                chartConfig={{
                  ...chartConfig,
                  color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`,
                }}
                bezier
                style={styles.chart}
              />
            ) : (
              <View style={styles.chartPlaceholder}>
                <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
              </View>
            )
          ) : monthlyHeartHealthData.length > 0 ? (
            <LineChart
              data={{
                labels: monthlyHeartHealthData.map(d => d.monthStart.toLocaleDateString('en-US', { month: 'short' })),
                datasets: [
                  {
                    data: monthlyHeartHealthData.map(d => d.averageValue),
                    color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`, // Red for heart health
                    strokeWidth: 2,
                  },
                ],
              }}
              width={screenWidth - 80}
              height={220}
              yAxisLabel=""
              yAxisSuffix="%"
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`,
              }}
              bezier
              style={styles.chart}
            />
          ) : (
            <View style={styles.chartPlaceholder}>
              <ThemedText style={styles.chartPlaceholderText}>No data available</ThemedText>
            </View>
          )}
        </ThemedView>
      </ScrollView>
    </SafeAreaView>
  );
}

const palette = {
  background: '#0C1626',
  card: '#121E33',
  cardLight: '#1A2332',
  text: '#E6ECF5',
  muted: '#8CA0C2',
  accent: '#12E38C',
  active: '#2D3748',
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: {
    padding: 20,
    gap: 20,
  },
  header: {
    gap: 4,
  },
  title: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: palette.muted,
    fontSize: 16,
  },
  activityCard: {
    backgroundColor: palette.cardLight,
    borderRadius: 18,
    padding: 20,
    gap: 16,
  },
  activityHeader: {
    alignItems: 'flex-start',
  },
  progressPercent: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '600',
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  dayLabel: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '500',
  },
  progressBar: {
    width: '100%',
    height: 4,
    borderRadius: 2,
  },
  progressBarActive: {
    backgroundColor: palette.accent,
  },
  progressBarInactive: {
    backgroundColor: palette.muted,
    opacity: 0.3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  summaryItem: {
    gap: 4,
  },
  summaryLabel: {
    color: palette.muted,
    fontSize: 14,
  },
  summaryValue: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: palette.cardLight,
    borderRadius: 18,
    padding: 20,
    gap: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chartTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  timeRangeToggle: {
    flexDirection: 'row',
    backgroundColor: palette.card,
    borderRadius: 8,
    padding: 2,
    gap: 4,
  },
  timeRangeButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  timeRangeButtonActive: {
    backgroundColor: palette.active,
  },
  timeRangeText: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: '500',
  },
  timeRangeTextActive: {
    color: palette.text,
    fontWeight: '600',
  },
  dateRange: {
    color: palette.muted,
    fontSize: 14,
    textAlign: 'right',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  chartPlaceholder: {
    minHeight: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartPlaceholderText: {
    color: palette.muted,
    fontSize: 14,
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
});
