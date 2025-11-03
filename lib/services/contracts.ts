import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type ContractRow = Database['public']['Tables']['contracts']['Row'];
export type ContractInsert = Database['public']['Tables']['contracts']['Insert'];
export type ContractUpdate = Database['public']['Tables']['contracts']['Update'];
export type MilestoneInsert = Database['public']['Tables']['milestones']['Insert'];
export type MilestoneUpdate = Database['public']['Tables']['milestones']['Update'];
export type MilestoneRow = Database['public']['Tables']['milestones']['Row'];

export type ContractSummary = {
  id: string;
  companyId: string;
  salesOwnerId: string;
  pmOwnerId: string | null;
  projectName: string;
  category: string | null;
  contractType: string;
  projectTypes: string[];
  devModes: string[];
  amount: number;
  depositDate: string | null;
  startDate: string | null;
  expectedEndDate: string | null;
  actualEndDate: string | null;
  status: string | null;
  company?: {
    id: string;
    name: string;
  } | null;
  salesOwner?: {
    id: string;
    name: string;
    role: string;
  } | null;
  pmOwner?: {
    id: string;
    name: string;
    role: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type ContractDetail = ContractSummary & {
  notes: string | null;
  milestones: MilestoneDetail[];
  projects: {
    id: string;
    name: string;
    status: string;
  }[];
};

export type MilestoneDetail = {
  id: string;
  contractId: string;
  kind: string;
  dueDate: string;
  amount: number;
  paid: boolean;
  paidDate: string | null;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
};

type ListContractsOptions = {
  companyId?: string;
  status?: string;
  salesOwnerId?: string;
  pmOwnerId?: string;
  startDateFrom?: string;
  endDateTo?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export const listContracts = async (
  client: DbClient,
  {
    companyId,
    status,
    salesOwnerId,
    pmOwnerId,
    startDateFrom,
    endDateTo,
    search,
    limit = 50,
    offset = 0,
  }: ListContractsOptions = {}
): Promise<{ data: ContractSummary[]; total: number }> => {
  let query = client
    .from('contracts')
    .select(
      `*,
      company:companies(id,name),
      sales_owner:people!contracts_sales_owner_id_fkey(id,name,role),
      pm_owner:people!contracts_pm_owner_id_fkey(id,name,role)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (companyId) {
    query = query.eq('company_id', companyId);
  }

  if (status) {
    query = query.eq('status', status);
  }

  if (salesOwnerId) {
    query = query.eq('sales_owner_id', salesOwnerId);
  }

  if (pmOwnerId) {
    query = query.eq('pm_owner_id', pmOwnerId);
  }

  if (startDateFrom) {
    query = query.gte('start_date', startDateFrom);
  }

  if (endDateTo) {
    query = query.lte('expected_end_date', endDateTo);
  }

  if (search) {
    query = query.or(
      `project_name.ilike.%${search}%,notes.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'Failed to load contracts', error.message);
  }

  return {
    data: (data ?? []).map(mapContractSummary),
    total: count ?? 0,
  };
};

export const getContractById = async (client: DbClient, id: string): Promise<ContractDetail> => {
  const { data, error } = await client
    .from('contracts')
    .select(
      `*,
      company:companies(*),
      sales_owner:people!contracts_sales_owner_id_fkey(*),
      pm_owner:people!contracts_pm_owner_id_fkey(*),
      milestones(*),
      projects(*)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load contract', error.message);
  }

  if (!data) {
    throw new ApiError(404, 'Contract not found');
  }

  const { milestones, projects, ...rest } = data as ContractRow & {
    milestones: MilestoneRow[] | null;
    projects: Database['public']['Tables']['projects']['Row'][] | null;
    company: { id: string; name: string } | null;
    sales_owner: { id: string; name: string; role: string } | null;
    pm_owner: { id: string; name: string; role: string } | null;
  };

  return {
    ...mapContractSummary(rest),
    notes: rest.notes ?? null,
    milestones: (milestones ?? [])
      .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
      .map(mapMilestone),
    projects: (projects ?? []).map((project) => ({
      id: project.id,
      name: project.name,
      status: project.status,
    })),
  };
};

export const createContract = async (client: DbClient, payload: ContractInsert) => {
  const { data, error } = await client
    .from('contracts')
    .insert(payload)
    .select('id')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create contract', error.message);
  }

  return getContractById(client, data.id);
};

export const updateContract = async (
  client: DbClient,
  id: string,
  payload: ContractUpdate
) => {
  const { error } = await client
    .from('contracts')
    .update(payload)
    .eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to update contract', error.message);
  }

  return getContractById(client, id);
};

export const deleteContract = async (client: DbClient, id: string) => {
  const { error } = await client.from('contracts').delete().eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to delete contract', error.message);
  }
};

export const createMilestone = async (
  client: DbClient,
  contractId: string,
  payload: MilestoneInsert
) => {
  const { data, error } = await client
    .from('milestones')
    .insert({ ...payload, contract_id: contractId })
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create milestone', error.message);
  }

  return mapMilestone(data);
};

export const updateMilestone = async (
  client: DbClient,
  contractId: string,
  milestoneId: string,
  payload: MilestoneUpdate
) => {
  await assertMilestoneContract(client, milestoneId, contractId);

  const { data, error } = await client
    .from('milestones')
    .update(payload)
    .eq('id', milestoneId)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update milestone', error.message);
  }

  return mapMilestone(data);
};

export const deleteMilestone = async (
  client: DbClient,
  contractId: string,
  milestoneId: string
) => {
  await assertMilestoneContract(client, milestoneId, contractId);

  const { error } = await client.from('milestones').delete().eq('id', milestoneId);

  if (error) {
    throw new ApiError(500, 'Failed to delete milestone', error.message);
  }
};

const mapContractSummary = (
  row: ContractRow & {
    company?: { id: string; name: string } | null;
    sales_owner?: { id: string; name: string; role: string } | null;
    pm_owner?: { id: string; name: string; role: string } | null;
  }
): ContractSummary => ({
  id: row.id,
  companyId: row.company_id,
  salesOwnerId: row.sales_owner_id,
  pmOwnerId: row.pm_owner_id ?? null,
  projectName: row.project_name,
  category: row.category ?? null,
  contractType: row.contract_type,
  projectTypes: row.project_types ?? [],
  devModes: row.dev_modes ?? [],
  amount: Number(row.amount),
  depositDate: row.deposit_date ?? null,
  startDate: row.start_date ?? null,
  expectedEndDate: row.expected_end_date ?? null,
  actualEndDate: row.actual_end_date ?? null,
  status: row.status ?? null,
  company: row.company ?? null,
  salesOwner: row.sales_owner ?? null,
  pmOwner: row.pm_owner ?? null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapMilestone = (row: MilestoneRow): MilestoneDetail => ({
  id: row.id,
  contractId: row.contract_id,
  kind: row.kind,
  dueDate: row.due_date,
  amount: Number(row.amount),
  paid: row.paid,
  paidDate: row.paid_date ?? null,
  memo: row.memo ?? null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const assertMilestoneContract = async (
  client: DbClient,
  milestoneId: string,
  contractId: string
) => {
  const { data, error } = await client
    .from('milestones')
    .select('contract_id')
    .eq('id', milestoneId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load milestone', error.message);
  }

  if (!data || data.contract_id !== contractId) {
    throw new ApiError(404, 'Milestone not found for contract');
  }
};

