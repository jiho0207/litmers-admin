import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type ProjectRow = Database['public']['Tables']['projects']['Row'];
export type ProjectInsert = Database['public']['Tables']['projects']['Insert'];
export type ProjectUpdate = Database['public']['Tables']['projects']['Update'];
export type WorkItemRow = Database['public']['Tables']['work_items']['Row'];
export type WorkItemInsert = Database['public']['Tables']['work_items']['Insert'];
export type WorkItemUpdate = Database['public']['Tables']['work_items']['Update'];

export type ProjectSummary = {
  id: string;
  contractId: string;
  name: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  contract?: {
    id: string;
    projectName: string;
    companyId: string;
  } | null;
};

export type ProjectDetail = ProjectSummary & {
  workItems: WorkItemDetail[];
};

export type WorkItemDetail = {
  id: string;
  projectId: string;
  assigneeId: string;
  role: string;
  title: string;
  memo: string | null;
  startDate: string | null;
  endDate: string | null;
  workloadPct: number | null;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    name: string;
    role: string;
  } | null;
};

type ListProjectsOptions = {
  status?: string;
  contractId?: string;
  assigneeId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export const listProjects = async (
  client: DbClient,
  { status, contractId, assigneeId, search, limit = 50, offset = 0 }: ListProjectsOptions = {}
): Promise<{ data: ProjectSummary[]; total: number }> => {
  let selectColumns = '*, contract:contracts(id, project_name, company_id)';

  if (assigneeId) {
    selectColumns += ', work_items:work_items!inner(assignee_id)';
  }

  let query = client
    .from('projects')
    .select(selectColumns, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq('status', status);
  }

  if (contractId) {
    query = query.eq('contract_id', contractId);
  }

  if (assigneeId) {
    query = query.eq('work_items.assignee_id', assigneeId);
  }

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'Failed to load projects', error.message);
  }

  return {
    data: (data ?? []).map(mapProjectSummary),
    total: count ?? 0,
  };
};

export const getProjectById = async (client: DbClient, id: string): Promise<ProjectDetail> => {
  const { data, error } = await client
    .from('projects')
    .select(
      `*,
      contract:contracts(id, project_name, company_id),
      work_items(*, assignee:people(id,name,role))
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load project', error.message);
  }

  if (!data) {
    throw new ApiError(404, 'Project not found');
  }

  const { work_items, ...rest } = data as ProjectRow & {
    work_items: (WorkItemRow & { assignee: { id: string; name: string; role: string } | null })[];
    contract: { id: string; project_name: string; company_id: string } | null;
  };

  return {
    ...mapProjectSummary(rest),
    workItems: (work_items ?? []).map(mapWorkItem),
  };
};

export const createProject = async (client: DbClient, payload: ProjectInsert) => {
  const { data, error } = await client
    .from('projects')
    .insert(payload)
    .select('id')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create project', error.message);
  }

  return getProjectById(client, data.id);
};

export const updateProject = async (
  client: DbClient,
  id: string,
  payload: ProjectUpdate
) => {
  const { error } = await client.from('projects').update(payload).eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to update project', error.message);
  }

  return getProjectById(client, id);
};

export const deleteProject = async (client: DbClient, id: string) => {
  const { error } = await client.from('projects').delete().eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to delete project', error.message);
  }
};

export const createWorkItem = async (
  client: DbClient,
  projectId: string,
  payload: WorkItemInsert
) => {
  const { data, error } = await client
    .from('work_items')
    .insert({ ...payload, project_id: projectId })
    .select('*, assignee:people(id,name,role)')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create work item', error.message);
  }

  return mapWorkItem(data as WorkItemRow & { assignee: { id: string; name: string; role: string } | null });
};

export const updateWorkItem = async (
  client: DbClient,
  projectId: string,
  workItemId: string,
  payload: WorkItemUpdate
) => {
  await assertWorkItemProject(client, workItemId, projectId);

  const { data, error } = await client
    .from('work_items')
    .update(payload)
    .eq('id', workItemId)
    .select('*, assignee:people(id,name,role)')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update work item', error.message);
  }

  return mapWorkItem(data as WorkItemRow & { assignee: { id: string; name: string; role: string } | null });
};

export const deleteWorkItem = async (
  client: DbClient,
  projectId: string,
  workItemId: string
) => {
  await assertWorkItemProject(client, workItemId, projectId);

  const { error } = await client.from('work_items').delete().eq('id', workItemId);

  if (error) {
    throw new ApiError(500, 'Failed to delete work item', error.message);
  }
};

const mapProjectSummary = (
  row: ProjectRow & {
    contract?: { id: string; project_name: string; company_id: string } | null;
  }
): ProjectSummary => ({
  id: row.id,
  contractId: row.contract_id,
  name: row.name,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  contract: row.contract
    ? {
        id: row.contract.id,
        projectName: row.contract.project_name,
        companyId: row.contract.company_id,
      }
    : null,
});

const mapWorkItem = (
  row: WorkItemRow & { assignee?: { id: string; name: string; role: string } | null }
): WorkItemDetail => ({
  id: row.id,
  projectId: row.project_id,
  assigneeId: row.assignee_id,
  role: row.role,
  title: row.title,
  memo: row.memo ?? null,
  startDate: row.start_date ?? null,
  endDate: row.end_date ?? null,
  workloadPct: row.workload_pct ? Number(row.workload_pct) : null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  assignee: row.assignee ? { ...row.assignee } : null,
});

const assertWorkItemProject = async (
  client: DbClient,
  workItemId: string,
  projectId: string
) => {
  const { data, error } = await client
    .from('work_items')
    .select('project_id')
    .eq('id', workItemId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load work item', error.message);
  }

  if (!data || data.project_id !== projectId) {
    throw new ApiError(404, 'Work item not found for project');
  }
};

