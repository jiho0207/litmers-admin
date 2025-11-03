import { cookies } from 'next/headers';

import type { NextRequest } from 'next/server';
import type { User } from '@supabase/supabase-js';

import { ApiError } from './errors';
import {
  createServerSupabaseClient,
  createServerSupabaseClientFromCookies,
  getSupabaseAdminClient,
} from '../supabase/server';

export type AppRole = 'admin' | 'manager' | 'member';

export type AppProfile = {
  id: string;
  role: AppRole;
  email: string | null;
  fullName: string | null;
  personId: string | null;
  metadata: Record<string, unknown>;
};

type GetAuthContextOptions = {
  request?: NextRequest;
  accessToken?: string;
};

export type AuthContext = {
  supabase: ReturnType<typeof createServerSupabaseClient>;
  authUser: User;
  profile: AppProfile;
};

export const getAuthContext = async (options: GetAuthContextOptions = {}): Promise<AuthContext> => {
  const explicitToken = options.accessToken ?? extractAccessTokenFromRequest(options.request);
  const supabase = explicitToken
    ? createServerSupabaseClient(explicitToken)
    : createServerSupabaseClientFromCookies();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(explicitToken ?? undefined);

  if (error) {
    throw new ApiError(401, 'Failed to retrieve session', error.message);
  }

  if (!user) {
    throw new ApiError(401, 'Not authenticated');
  }

  return { supabase, authUser: user, profile: mapUserToProfile(user) };
};

const mapUserToProfile = (user: User): AppProfile => {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const role = normalizeRole(metadata.role);

  return {
    id: user.id,
    role,
    email: user.email,
    fullName: (metadata.full_name as string | undefined) ?? user.email ?? null,
    personId: (metadata.person_id as string | undefined) ?? null,
    metadata,
  };
};

const normalizeRole = (value: unknown): AppRole => {
  if (value === 'admin' || value === 'manager' || value === 'member') {
    return value;
  }

  return 'member';
};

export const requireAdmin = (profile: AppProfile) => {
  if (profile.role !== 'admin') {
    throw new ApiError(403, 'Admin role required');
  }
};

export const requireManagerOrAdmin = (profile: AppProfile) => {
  if (profile.role !== 'admin' && profile.role !== 'manager') {
    throw new ApiError(403, 'Manager or admin role required');
  }
};

export const getAdminClient = () => getSupabaseAdminClient();

export const getServiceSupabaseFromHeaders = (authorization?: string) => {
  if (!authorization) {
    throw new ApiError(401, 'Authorization header missing');
  }

  const [scheme, token] = authorization.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw new ApiError(401, 'Invalid authorization header');
  }

  return createServerSupabaseClient(token);
};

export const getSessionTokenFromCookies = () => {
  const cookieStore = cookies();
  return (
    cookieStore.get('sb-access-token')?.value ??
    cookieStore.get('supabase-access-token')?.value ??
    cookieStore.get('sb-token')?.value
  );
};

const extractAccessTokenFromRequest = (request?: NextRequest) => {
  const authorization = request?.headers.get('authorization');

  if (!authorization) {
    return undefined;
  }

  const [scheme, token] = authorization.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return undefined;
  }

  return token;
};

