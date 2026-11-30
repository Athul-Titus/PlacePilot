import { supabase } from '@/lib/supabase';
import type { Company } from '@/types/models';
import { normaliseCompanyName } from '@/utils/normalise';

export async function listCompanies(): Promise<Company[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as Company[];
}

export async function findOrCreateCompany(
  userId: string,
  name: string,
): Promise<Company> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const trimmed = name.trim();
  const normalised = normaliseCompanyName(trimmed);
  if (!normalised) {
    throw new Error('Company name is required.');
  }

  const { data: existing, error: fetchError } = await supabase
    .from('companies')
    .select('*')
    .eq('user_id', userId)
    .eq('normalised_name', normalised)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (existing) return existing as Company;

  const { data: created, error: insertError } = await supabase
    .from('companies')
    .insert({
      user_id: userId,
      name: trimmed,
      normalised_name: normalised,
    })
    .select('*')
    .single();

  if (insertError) throw insertError;
  return created as Company;
}
