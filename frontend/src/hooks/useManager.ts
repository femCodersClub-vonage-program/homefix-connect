import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  closeIncident,
  getManagerIncident,
  getNotifications,
  type CloseIncidentResponse,
} from '../api/manager.js';

export const MANAGER_POLL_MS = 5_000;

export function managerIncidentKey(incidentId: string) {
  return ['manager-incident', incidentId] as const;
}

export function managerNotificationsKey(incidentId: string) {
  return ['manager-notifications', incidentId] as const;
}

export function useManagerIncident(incidentId: string) {
  return useQuery({
    queryKey: managerIncidentKey(incidentId),
    queryFn: () => getManagerIncident(incidentId),
    refetchInterval: (query) =>
      query.state.data?.status === 'CLOSED' ? false : MANAGER_POLL_MS,
  });
}

export function useNotifications(incidentId: string, poll: boolean) {
  return useQuery({
    queryKey: managerNotificationsKey(incidentId),
    queryFn: () => getNotifications(incidentId),
    refetchInterval: poll ? MANAGER_POLL_MS : false,
  });
}

export function useCloseIncident(incidentId: string) {
  const queryClient = useQueryClient();

  return useMutation<CloseIncidentResponse, Error, void>({
    mutationKey: ['close-incident', incidentId],
    mutationFn: () => closeIncident(incidentId),
    retry: false,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: managerIncidentKey(incidentId),
        }),
        queryClient.invalidateQueries({
          queryKey: managerNotificationsKey(incidentId),
        }),
      ]),
  });
}
