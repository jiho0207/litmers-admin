import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type CompanyRow = Database['public']['Tables']['companies']['Row'];
export type CompanyInsert = Database['public']['Tables']['companies']['Insert'];
export type CompanyUpdate = Database['public']['Tables']['companies']['Update'];
export type CompanyContactRow = Database['public']['Tables']['company_contacts']['Row'];
export type CompanyContactInsert = Database['public']['Tables']['company_contacts']['Insert'];
export type CompanyContactUpdate = Database['public']['Tables']['company_contacts']['Update'];

type ListCompaniesOptions = {
  search?: string;
  limit?: number;
  offset?: number;
};

export const listCompanies = async (
  client: DbClient,
  { search, limit = 50, offset = 0 }: ListCompaniesOptions = {}
): Promise<{ data: CompanyRow[]; total: number }> => {
  let query = client
    .from('companies')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new ApiError(500, 'Failed to load companies', error.message);
  }

  return {
    data: data ?? [],
    total: count ?? 0,
  };
};

export const getCompanyById = async (client: DbClient, id: string) => {
  const { data, error } = await client
    .from('companies')
    .select('*, company_contacts(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load company', error.message);
  }

  if (!data) {
    throw new ApiError(404, 'Company not found');
  }

  return data as CompanyRow & { company_contacts: CompanyContactRow[] | null };
};

export const createCompany = async (client: DbClient, payload: CompanyInsert) => {
  const { data, error } = await client
    .from('companies')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create company', error.message);
  }

  return data;
};

export const updateCompany = async (client: DbClient, id: string, payload: CompanyUpdate) => {
  const { data, error } = await client
    .from('companies')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update company', error.message);
  }

  return data;
};

export const deleteCompany = async (client: DbClient, id: string) => {
  const { error } = await client.from('companies').delete().eq('id', id);

  if (error) {
    throw new ApiError(500, 'Failed to delete company', error.message);
  }
};

export const listCompanyContacts = async (client: DbClient, companyId: string) => {
  const { data, error } = await client
    .from('company_contacts')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new ApiError(500, 'Failed to load company contacts', error.message);
  }

  return data ?? [];
};

export const createCompanyContact = async (
  client: DbClient,
  companyId: string,
  payload: CompanyContactInsert
) => {
  await assertCompanyExists(client, companyId);

  const { data, error } = await client
    .from('company_contacts')
    .insert({ ...payload, company_id: companyId })
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to create company contact', error.message);
  }

  return data;
};

export const updateCompanyContact = async (
  client: DbClient,
  companyId: string,
  contactId: string,
  payload: CompanyContactUpdate
) => {
  await assertContactCompany(client, contactId, companyId);

  const { data, error } = await client
    .from('company_contacts')
    .update(payload)
    .eq('id', contactId)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update company contact', error.message);
  }

  return data;
};

export const deleteCompanyContact = async (
  client: DbClient,
  companyId: string,
  contactId: string
) => {
  await assertContactCompany(client, contactId, companyId);

  const { error } = await client.from('company_contacts').delete().eq('id', contactId);

  if (error) {
    throw new ApiError(500, 'Failed to delete company contact', error.message);
  }
};

const assertCompanyExists = async (client: DbClient, companyId: string) => {
  const { data, error } = await client
    .from('companies')
    .select('id')
    .eq('id', companyId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load company', error.message);
  }

  if (!data) {
    throw new ApiError(404, 'Company not found');
  }
};

const assertContactCompany = async (
  client: DbClient,
  contactId: string,
  companyId: string
) => {
  const { data, error } = await client
    .from('company_contacts')
    .select('company_id')
    .eq('id', contactId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, 'Failed to load contact', error.message);
  }

  if (!data || data.company_id !== companyId) {
    throw new ApiError(404, 'Company contact not found');
  }
};

