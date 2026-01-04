import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://bgdgcbmwhxnakkcnpzsn.supabase.co';// Your Supabase URL
const supabasePublishableKey = 'sb_publishable_xmfU_Cqj_4TI46VhVmmvhA_BWHNtrDM';// Public anon key

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});