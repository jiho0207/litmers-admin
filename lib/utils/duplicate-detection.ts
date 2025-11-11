import { getBrowserSupabaseClient } from "@/lib/supabase/client"

type DuplicateInfo = {
  id: string
  name: string
}

export async function checkDuplicateBusinessRegistration(registrationNumber: string): Promise<DuplicateInfo | null> {
  const value = registrationNumber.trim()
  if (!value) return null

  const supabase = getBrowserSupabaseClient()
  const { data, error } = await supabase
    .from("companies")
    .select("id,name,business_registration_number")
    .eq("business_registration_number", value)
    .maybeSingle()

  if (error && error.code !== "PGRST116") {
    throw new Error(error.message)
  }

  if (!data) {
    return null
  }

  return {
    id: data.id,
    name: data.name,
  }
}
