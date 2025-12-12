import { supabase } from '@/lib/supabase';

export interface UserProfile {
  id: string;
  display_name: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  date_of_birth: string | null;
  gender: string | null;
  distance_unit: 'km' | 'mi';
  pace_unit: 'min_per_km' | 'min_per_mile';
  created_at: string;
  updated_at: string;
}

export interface UpdateUserProfileData {
  display_name?: string;
  height_cm?: number | null;
  weight_kg?: number | null;
  date_of_birth?: string | null;
  gender?: string | null;
  distance_unit?: 'km' | 'mi';
  pace_unit?: 'min_per_km' | 'min_per_mile';
}

export const userService = {
  /**
   * Get current user's profile
   */
  async getProfile(): Promise<{ data: UserProfile | null; error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { data: null, error: new Error('User not authenticated') };
      }

      const { data, error } = await supabase.from('users').select('*').eq('id', user.id).single();

      if (error) {
        return { data: null, error: new Error(error.message) };
      }

      return { data: data as UserProfile, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  },

  /**
   * Check if a display name (username) is already taken by another user
   */
  async isDisplayNameTaken(displayName: string, currentUserId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .eq('display_name', displayName.trim())
        .neq('id', currentUserId)
        .limit(1);

      if (error) {
        console.error('Error checking display name:', error);
        return false; // If error, allow update (better UX than blocking)
      }

      return (data?.length || 0) > 0;
    } catch (error) {
      console.error('Error checking display name:', error);
      return false;
    }
  },

  /**
   * Update user profile - ALL changes are saved to Supabase
   */
  async updateProfile(updates: UpdateUserProfileData): Promise<{ error: Error | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { error: new Error('User not authenticated') };
      }

      // Check if display_name is being updated and if it's taken
      if (updates.display_name) {
        const isTaken = await this.isDisplayNameTaken(updates.display_name, user.id);
        if (isTaken) {
          return { error: new Error('Username is taken. Please choose another username.') };
        }
      }

      const { error } = await supabase.from('users').update(updates).eq('id', user.id);

      if (error) {
        return { error: new Error(error.message) };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },
};

