import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { peopleApi } from '@/lib/api-client/people';
import type { CreatePersonInput, PersonPermissionsInput } from '@/lib/validation/people';

type PeopleListParams = {
  role?: string;
  active?: boolean;
  search?: string;
};

export function usePeopleQuery(params?: PeopleListParams) {
  return useQuery({
    queryKey: ['people', params],
    queryFn: () => peopleApi.list(params),
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useCreatePersonMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePersonInput) => peopleApi.create(input),
    onSuccess: () => {
      // Invalidate people list to refetch
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
  });
}

export function useCreatePersonPermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ personId, input }: { personId: string; input: PersonPermissionsInput }) =>
      peopleApi.createPermissions(personId, input),
    onSuccess: (_, variables) => {
      // Invalidate people list to refetch updated permissions
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
  });
}

