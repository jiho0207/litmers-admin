import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type PersonRow = Database['public']['Tables']['people']['Row'];
export type PersonInsert = Database['public']['Tables']['people']['Insert'];
export type PersonUpdate = Database['public']['Tables']['people']['Update'];
export type PersonPermissionsRow = Database['public']['Tables']['person_permissions']['Row'];

export type PersonPermissions = {
  personalWorkAccess: boolean;
  projectMenuAccess: boolean;
  projectCostAccess: boolean;
  clientMenuAccess: boolean;
  workforceMenuAccess: boolean;
  managerDashboardAccess: boolean;
  settingsMenuAccess: boolean;
};

export type PersonWithPermissions = PersonRow & {
  permissions: PersonPermissions;
};

const defaultPermissions: PersonPermissions = {
  personalWorkAccess: true,
  projectMenuAccess: false,
  projectCostAccess: false,
  clientMenuAccess: false,
  workforceMenuAccess: false,
  managerDashboardAccess: false,
  settingsMenuAccess: false,
};

const mapPermissions = (row?: PersonPermissionsRow | null): PersonPermissions => {
  if (!row) {
    return defaultPermissions;
  }

  return {
    personalWorkAccess: row.personal_work_access,
    projectMenuAccess: row.project_menu_access,
    projectCostAccess: row.project_cost_access,
    clientMenuAccess: row.client_menu_access,
    workforceMenuAccess: row.workforce_menu_access,
    managerDashboardAccess: row.manager_dashboard_access,
    settingsMenuAccess: row.settings_menu_access,
  };
};

type ListPeopleOptions = {
  role?: PersonRow['role'];
  active?: boolean;
  search?: string;
};

export const listPeopleWithPermissions = async (
  client: DbClient,
  { role, active, search }: ListPeopleOptions = {}
) => {
  let query = client
    .from('people')
    .select('*, person_permissions(*)')
    .order('created_at', { ascending: false });

  if (role) {
    query = query.eq('role', role);
  }

  if (typeof active === 'boolean') {
    query = query.eq('active', active);
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new ApiError(500, 'Failed to load people', error.message);
  }

  return (data ?? []).map((row) => {
    const { person_permissions, ...rest } = row as PersonRow & {
      person_permissions: PersonPermissionsRow | null;
    };

    return {
      ...rest,
      permissions: mapPermissions(person_permissions),
    } satisfies PersonWithPermissions;
  });
};

export const getPersonWithPermissions = async (client: DbClient, id: string) => {
  const { data, error } = await client
    .from('people')
    .select('*, person_permissions(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load person', error.message);
  }

  if (!data) {
    throw new ApiError(404, 'Person not found');
  }

  const { person_permissions, ...rest } = data as PersonRow & {
    person_permissions: PersonPermissionsRow | null;
  };

  return {
    ...rest,
    permissions: mapPermissions(person_permissions),
  } satisfies PersonWithPermissions;
};

export const upsertPersonPermissions = async (
  client: DbClient,
  personId: string,
  permissions: Partial<PersonPermissions>
) => {
  const { data: existing, error: existingError } = await client
    .from('person_permissions')
    .select('*')
    .eq('person_id', personId)
    .maybeSingle();

  if (existingError) {
    throw new ApiError(500, 'Failed to load existing permissions', existingError.message);
  }

  const payload = {
    person_id: personId,
    personal_work_access:
      permissions.personalWorkAccess ?? existing?.personal_work_access ?? defaultPermissions.personalWorkAccess,
    project_menu_access:
      permissions.projectMenuAccess ?? existing?.project_menu_access ?? defaultPermissions.projectMenuAccess,
    project_cost_access:
      permissions.projectCostAccess ?? existing?.project_cost_access ?? defaultPermissions.projectCostAccess,
    client_menu_access:
      permissions.clientMenuAccess ?? existing?.client_menu_access ?? defaultPermissions.clientMenuAccess,
    workforce_menu_access:
      permissions.workforceMenuAccess ?? existing?.workforce_menu_access ?? defaultPermissions.workforceMenuAccess,
    manager_dashboard_access:
      permissions.managerDashboardAccess ??
      existing?.manager_dashboard_access ??
      defaultPermissions.managerDashboardAccess,
    settings_menu_access:
      permissions.settingsMenuAccess ?? existing?.settings_menu_access ?? defaultPermissions.settingsMenuAccess,
  };

  const { data, error } = await client
    .from('person_permissions')
    .upsert(payload, { onConflict: 'person_id' })
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update person permissions', error.message);
  }

  return mapPermissions(data);
};

export const createPerson = async (client: DbClient, payload: PersonInsert) => {
  const { data, error } = await client
    .from('people')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create person', error.message);
  }

  await ensurePermissionsRow(client, data.id);

  return getPersonWithPermissions(client, data.id);
};

export const updatePerson = async (client: DbClient, id: string, payload: PersonUpdate) => {
  const { data, error } = await client
    .from('people')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update person', error.message);
  }

  return getPersonWithPermissions(client, data.id);
};

export const deactivatePerson = async (client: DbClient, id: string) => {
  const { error } = await client.from('people').update({ active: false }).eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to deactivate person', error.message);
  }
};

const ensurePermissionsRow = async (client: DbClient, personId: string) => {
  const { error } = await client
    .from('person_permissions')
    .insert({ person_id: personId })
    .select('person_id')
    .maybeSingle();

  if (error && error.code !== '23505') {
    throw new ApiError(500, 'Failed to initialize person permissions', error.message);
  }
};

