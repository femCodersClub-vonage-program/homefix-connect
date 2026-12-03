import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  changeVisitStatus,
  type VisitStatusChange,
  type VisitStatusResponse,
} from '../api/incidents.js';

export function useVisitStatus(incidentId: string) {
  const queryClient = useQueryClient();

  return useMutation<VisitStatusResponse, Error, VisitStatusChange>({
    mutationKey: ['visit-status', incidentId],
    mutationFn: (status) => changeVisitStatus(incidentId, status),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['incident', incidentId],
      });
    },
  });
}
