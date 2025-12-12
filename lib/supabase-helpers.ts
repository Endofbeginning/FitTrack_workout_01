import { supabase } from './supabase';

/**
 * Helper function to ensure data persistence with retry logic
 * Useful for critical operations that must succeed
 */
export async function persistWithRetry<T>(
  operation: () => Promise<{ data: T | null; error: Error | null }>,
  maxRetries = 3,
  delayMs = 1000,
): Promise<{ data: T | null; error: Error | null }> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const result = await operation();

    if (!result.error) {
      return result;
    }

    lastError = result.error;

    // Wait before retrying (exponential backoff)
    if (attempt < maxRetries - 1) {
      await new Promise(resolve => setTimeout(resolve, delayMs * Math.pow(2, attempt)));
    }
  }

  return { data: null, error: lastError };
}

/**
 * Check if Supabase is properly configured
 */
export function isSupabaseConfigured(): boolean {
  const url = supabase.supabaseUrl;
  const key = supabase.supabaseKey;
  return !!(url && key && url !== '' && key !== '');
}

/**
 * Get network status (basic check)
 */
export async function checkNetworkConnection(): Promise<boolean> {
  try {
    // Simple check - try to get session
    const { error } = await supabase.auth.getSession();
    // If we get any response (even an error), network is working
    return true;
  } catch {
    return false;
  }
}

