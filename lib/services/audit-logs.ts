import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type AuditLogRow = Database['public']['Tables']['audit_logs']['Row'];

type ListAuditLogsOptions = {
  entityType?: string;
  entityId?: string;
  action?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export const listAuditLogs = async (
  client: DbClient,
  { entityType, entityId, action, search, limit = 50, offset = 0 }: ListAuditLogsOptions = {}
): Promise<{ data: AuditLogRow[]; total: number }> => {
  let query = client
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (entityType) {
    query = query.eq('entity_type', entityType);
  }

  if (entityId) {
    query = query.eq('entity_id', entityId);
  }

  if (action) {
    query = query.eq('action', action);
  }

  if (search) {
    query = query.ilike('message', `%${search}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'Failed to load audit logs', error.message);
  }

  return {
    data: data ?? [],
    total: count ?? 0,
  };
};

