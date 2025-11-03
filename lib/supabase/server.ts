import { cookies } from 'next/headers';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from './database.types';

const resolveSupabaseUrl = () => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not defined');
  }

  return process.env.NEXT_PUBLIC_SUPABASE_URL;
};

const resolveAnonKey = () => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY is not defined');
  }

  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
};

const resolveServiceRoleKey = () => {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not defined');
  }

  return process.env.SUPABASE_SERVICE_ROLE_KEY;
};

export const createServerSupabaseClient = (accessToken?: string): SupabaseClient<Database> => {
  const headers: Record<string, string> = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return createClient<Database>(resolveSupabaseUrl(), resolveAnonKey(), {
    global: { headers },
    auth: {
      autoRefreshToken: Boolean(accessToken),
      persistSession: false,
    },
  });
};

export const createServerSupabaseClientFromCookies = (): SupabaseClient<Database> => {
  const cookieStore = cookies();
  const accessToken =
    cookieStore.get('sb-access-token')?.value ??
    cookieStore.get('supabase-access-token')?.value ??
    cookieStore.get('sb-token')?.value;

  return createServerSupabaseClient(accessToken);
};

let adminClient: SupabaseClient<Database> | undefined;

export const getSupabaseAdminClient = (): SupabaseClient<Database> => {
  if (!adminClient) {
    adminClient = createClient<Database>(resolveSupabaseUrl(), resolveServiceRoleKey(), {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return adminClient;
};

