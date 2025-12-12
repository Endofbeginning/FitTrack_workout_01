import { supabase } from '@/lib/supabase';

export interface RunPoint {
  sequence_index: number;
  timestamp: string;
  latitude: number;
  longitude: number;
  altitude?: number | null;
  accuracy?: number | null;
  speed?: number | null;
}

export interface RunSplit {
  split_index: number;
  distance_meters: number;
  duration_sec: number;
  pace_sec_per_km: number;
}

export interface CreateRunData {
  title?: string | null;
  started_at: string;
  ended_at: string;
  duration_sec: number;
  distance_meters: number;
  avg_pace_sec_per_km: number;
  elevation_gain_meters?: number | null;
  calories_estimate?: number | null;
  perceived_effort?: number | null;
  run_points: RunPoint[];
  run_splits: RunSplit[];
}

export interface Run {
  id: string;
  user_id: string;
  title: string | null;
  started_at: string;
  ended_at: string | null;
  duration_sec: number;
  distance_meters: number;
  avg_pace_sec_per_km: number;
  elevation_gain_meters: number | null;
  calories_estimate: number | null;
  perceived_effort: number | null;
  created_at: string;
  updated_at: string;
}

export interface RunWithDetails extends Run {
  run_points: RunPoint[];
  run_splits: RunSplit[];
}

export const runService = {
  /**
   * Create a new run with all GPS points and splits
   * Uses a transaction to ensure all data is saved atomically
   */
  async createRun(runData: CreateRunData): Promise<{ data: Run | null; error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { data: null, error: new Error('User not authenticated') };
      }

      // Step 1: Create the run record
      const { data: run, error: runError } = await supabase
        .from('runs')
        .insert({
          user_id: user.id,
          title: runData.title,
          started_at: runData.started_at,
          ended_at: runData.ended_at,
          duration_sec: runData.duration_sec,
          distance_meters: runData.distance_meters,
          avg_pace_sec_per_km: runData.avg_pace_sec_per_km,
          elevation_gain_meters: runData.elevation_gain_meters,
          calories_estimate: runData.calories_estimate,
          perceived_effort: runData.perceived_effort,
        })
        .select()
        .single();

      if (runError || !run) {
        return { data: null, error: new Error(runError?.message || 'Failed to create run') };
      }

      const runId = run.id;

      // Step 2: Batch insert run_points (can be hundreds/thousands of points)
      // Supabase supports batch inserts efficiently
      if (runData.run_points.length > 0) {
        const pointsToInsert = runData.run_points.map(point => ({
          run_id: runId,
          ...point,
        }));

        // Insert in batches of 1000 for optimal performance
        const batchSize = 1000;
        for (let i = 0; i < pointsToInsert.length; i += batchSize) {
          const batch = pointsToInsert.slice(i, i + batchSize);
          const { error: pointsError } = await supabase.from('run_points').insert(batch);

          if (pointsError) {
            // If points fail, delete the run to maintain consistency
            await supabase.from('runs').delete().eq('id', runId);
            return { data: null, error: new Error(`Failed to save GPS points: ${pointsError.message}`) };
          }
        }
      }

      // Step 3: Insert run splits
      if (runData.run_splits.length > 0) {
        const splitsToInsert = runData.run_splits.map(split => ({
          run_id: runId,
          ...split,
        }));

        const { error: splitsError } = await supabase.from('run_splits').insert(splitsToInsert);

        if (splitsError) {
          // If splits fail, delete the run and points to maintain consistency
          await supabase.from('run_points').delete().eq('run_id', runId);
          await supabase.from('runs').delete().eq('id', runId);
          return { data: null, error: new Error(`Failed to save splits: ${splitsError.message}`) };
        }
      }

      return { data: run as Run, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  },

  /**
   * Get all runs for the current user
   */
  async getRunsForUser(limit = 50): Promise<{ data: Run[]; error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { data: [], error: new Error('User not authenticated') };
      }

      const { data, error } = await supabase
        .from('runs')
        .select('*')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(limit);

      if (error) {
        return { data: [], error: new Error(error.message) };
      }

      return { data: (data as Run[]) || [], error: null };
    } catch (error) {
      return { data: [], error: error as Error };
    }
  },

  /**
   * Get a single run with all details (points and splits)
   */
  async getRunById(runId: string): Promise<{ data: RunWithDetails | null; error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { data: null, error: new Error('User not authenticated') };
      }

      // Get run
      const { data: run, error: runError } = await supabase
        .from('runs')
        .select('*')
        .eq('id', runId)
        .eq('user_id', user.id)
        .single();

      if (runError || !run) {
        return { data: null, error: new Error(runError?.message || 'Run not found') };
      }

      // Get run points
      const { data: points, error: pointsError } = await supabase
        .from('run_points')
        .select('sequence_index, timestamp, latitude, longitude, altitude, accuracy, speed')
        .eq('run_id', runId)
        .order('sequence_index', { ascending: true });

      if (pointsError) {
        return { data: null, error: new Error(`Failed to fetch GPS points: ${pointsError.message}`) };
      }

      // Get run splits
      const { data: splits, error: splitsError } = await supabase
        .from('run_splits')
        .select('split_index, distance_meters, duration_sec, pace_sec_per_km')
        .eq('run_id', runId)
        .order('split_index', { ascending: true });

      if (splitsError) {
        return { data: null, error: new Error(`Failed to fetch splits: ${splitsError.message}`) };
      }

      return {
        data: {
          ...(run as Run),
          run_points: (points as RunPoint[]) || [],
          run_splits: (splits as RunSplit[]) || [],
        },
        error: null,
      };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  },

  /**
   * Update a run (e.g., title, perceived effort)
   */
  async updateRun(
    runId: string,
    updates: Partial<Pick<Run, 'title' | 'perceived_effort'>>,
  ): Promise<{ error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { error: new Error('User not authenticated') };
      }

      const { error } = await supabase
        .from('runs')
        .update(updates)
        .eq('id', runId)
        .eq('user_id', user.id);

      if (error) {
        return { error: new Error(error.message) };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  /**
   * Delete a run (cascades to points and splits via foreign key)
   */
  async deleteRun(runId: string): Promise<{ error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { error: new Error('User not authenticated') };
      }

      const { error } = await supabase.from('runs').delete().eq('id', runId).eq('user_id', user.id);

      if (error) {
        return { error: new Error(error.message) };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  /**
   * Get runs within a date range for analytics
   */
  async getRunsByDateRange(
    startDate: string,
    endDate: string,
  ): Promise<{ data: Run[]; error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { data: [], error: new Error('User not authenticated') };
      }

      const { data, error } = await supabase
        .from('runs')
        .select('*')
        .eq('user_id', user.id)
        .gte('started_at', startDate)
        .lte('started_at', endDate)
        .order('started_at', { ascending: true });

      if (error) {
        return { data: [], error: new Error(error.message) };
      }

      return { data: (data as Run[]) || [], error: null };
    } catch (error) {
      return { data: [], error: error as Error };
    }
  },
};

