import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const globalSupabase = globalThis as typeof globalThis & {
  __koraMarketplaceSupabase?: SupabaseClient;
};

export const supabase =
  supabaseUrl && supabasePublishableKey
    ? (globalSupabase.__koraMarketplaceSupabase ??= createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }))
    : null;

export function getSupabaseClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your local .env file.',
    );
  }

  return supabase;
}

export async function getSignedProofUrl(pathOrUrl: string): Promise<string> {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://') || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  if (!supabase) return pathOrUrl;
  const { data, error } = await supabase.storage
    .from('order-payment-proofs')
    .createSignedUrl(pathOrUrl, 300);
  if (error || !data?.signedUrl) {
    return pathOrUrl;
  }
  return data.signedUrl;
}
