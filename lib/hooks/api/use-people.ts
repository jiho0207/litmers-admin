import type { UseQueryOptions } from "@tanstack/react-query"

import type { Person } from "@/lib/types"
import { entityKeys, useEntityMutation, useEntityQuery } from "@/lib/react-query/hooks"
import { createPerson, deletePerson, fetchPeople, updatePerson } from "@/lib/supabase/repositories"

export function usePeopleQuery(options?: UseQueryOptions<Person[]>) {
  return useEntityQuery(entityKeys.people.all, fetchPeople, options)
}

export function useCreatePerson() {
  return useEntityMutation([entityKeys.people.all], (person: Person) => createPerson(person))
}

export function useUpdatePerson() {
  return useEntityMutation(
    [entityKeys.people.all],
    ({ id, updates }: { id: string; updates: Partial<Person> }) => updatePerson(id, updates),
  )
}

export function useDeletePerson() {
  return useEntityMutation([entityKeys.people.all], (id: string) => deletePerson(id))
}
