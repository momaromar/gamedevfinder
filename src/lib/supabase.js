import { createClient } from '@supabase/supabase-js';

const url = process.env.REACT_APP_SUPABASE_URL?.trim();
const key = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.REACT_APP_SUPABASE_ANON_KEY?.trim();

export function configurationError(projectUrl, publicKey) {
  if (!projectUrl || !publicKey) return 'Add your Supabase project URL and publishable key to .env.local, then restart the app.';
  try {
    const parsed = new URL(projectUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error();
  } catch { return 'REACT_APP_SUPABASE_URL must be a complete Supabase project URL.'; }
  if (publicKey.startsWith('sb_secret_')) return 'Use a publishable key in the browser, never a Supabase secret key.';
  if (publicKey.startsWith('eyJ')) {
    try {
      const payload = JSON.parse(atob(publicKey.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.role !== 'anon') return 'Only the legacy anon key or a publishable key may be used in this app.';
    } catch { return 'The legacy anon key is invalid. Copy a publishable key from your Supabase project.'; }
  } else if (!publicKey.startsWith('sb_publishable_')) return 'Copy a publishable key or legacy anon key from your Supabase project.';
  return '';
}

export const supabaseConfigurationError = configurationError(url, key);
export const supabase = supabaseConfigurationError ? null : createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export function appRedirect(recovery = false) {
  return `${window.location.origin}/${recovery ? '?mode=recovery' : ''}`;
}

export function errorMessage(error) {
  if (error?.code === '23505') return 'A collaboration request already exists between you. Refresh to see its status.';
  if (['42P01', 'PGRST205', 'PGRST202'].includes(error?.code)) return 'The database setup is incomplete. Run the migration in SUPABASE_SETUP.md, then retry.';
  if (error?.code === '42501') return 'This action is not allowed. Check that your profile is published and your session is current.';
  if (/fetch|network/i.test(error?.message || '')) return 'Could not reach Supabase. Check your connection and try again.';
  return error?.message || 'Something went wrong. Please try again.';
}
