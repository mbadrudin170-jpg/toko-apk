import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

import { log } from '../../shared_react_native/src/log/logger';
import type { DatabaseTokoApk } from '../repo/baris-supabase';

const urlSupabase = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const kunciAnonSupabase =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
const supabaseTerkonfigurasi =
  urlSupabase.length > 0 && kunciAnonSupabase.length > 0;

log.info({ supabaseTerkonfigurasi, urlSupabase });

// Penyimpanan sesi Supabase di penyimpanan aman perangkat, bukan
// AsyncStorage biasa, karena sesi memuat token akses dan token segar.
const penyimpananAman = {
  getItem: (kunci: string) => SecureStore.getItemAsync(kunci),
  setItem: (kunci: string, nilai: string) =>
    SecureStore.setItemAsync(kunci, nilai),
  removeItem: (kunci: string) => SecureStore.deleteItemAsync(kunci),
};

export { urlSupabase, kunciAnonSupabase };

export const klienSupabase = supabaseTerkonfigurasi
  ? createClient<DatabaseTokoApk>(urlSupabase, kunciAnonSupabase, {
      auth: {
        storage: penyimpananAman,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function supabaseSiap(): boolean {
  log.info({ supabaseTerkonfigurasi });
  return supabaseTerkonfigurasi;
}
