import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { settingsApi } from '@/lib/api-client/settings';
import type { SettingsUpdateInput } from '@/lib/validation/settings';

export function useSettingsQuery() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<SettingsUpdateInput>) => settingsApi.update(input),
    onSuccess: (data) => {
      queryClient.setQueryData(['settings'], data);
    },
  });
}
