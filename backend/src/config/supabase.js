import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key';

const isConfigured = 
  process.env.SUPABASE_URL && 
  process.env.SUPABASE_SERVICE_ROLE_KEY && 
  !process.env.SUPABASE_URL.includes('placeholder') &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('placeholder');

if (!isConfigured) {
  console.warn('⚠️  Supabase Admin Client: Using placeholder credentials. Set real SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env before executing database queries.');
}

/**
 * Supabase Admin Client (Service Role)
 * Used strictly in the backend to perform privileged operations and verify JWT tokens.
 * NEVER expose this or the service key to the frontend.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export default supabaseAdmin;
