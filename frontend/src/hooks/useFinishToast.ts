import { useEffect, useRef, useState } from 'react';

import type { IncidentDetailData, UserRole } from '../api/incidents.js';
import { getIncidentNotifications } from '../api/notifications.js';
import {
  completedMessage,
  detectFinishEvent,
  FINISH_TOAST_MESSAGES,
  notificationsSettled,
  type FinishSnapshot,
} from '../lib/finishToast.js';

export const FINISH_TOAST_DURATION_MS = 5_000;
// Mientras los SMS sigan en cola/enviados, se vuelve a mirar unas pocas veces
// para que el toast pase a «enviadas» o «algunas no se pudieron enviar».
export const NOTIFICATIONS_POLL_MS = 2_000;
export const NOTIFICATIONS_MAX_POLLS = 5;

/**
 * E4-01: mensaje del toast de fin de visita según el estado real
 * (visita, incidencia y notificaciones). `null` = no se muestra.
 */
export function useFinishToast(
  incidentId: string,
  role: UserRole,
  incident: IncidentDetailData | undefined,
): string | null {
  const [message, setMessage] = useState<string | null>(null);
  const previous = useRef<FinishSnapshot | undefined>(undefined);

  const incidentStatus = incident?.status;
  const visitStatus = incident ? (incident.visit?.status ?? null) : undefined;

  useEffect(() => {
    if (incidentStatus === undefined || visitStatus === undefined) {
      return;
    }

    const next: FinishSnapshot = { incidentStatus, visitStatus };
    const event = detectFinishEvent(previous.current, next);
    previous.current = next;

    if (event === 'closed') {
      setMessage(FINISH_TOAST_MESSAGES.closed);
      return;
    }

    if (event === 'not_completed') {
      setMessage(FINISH_TOAST_MESSAGES.notCompleted);
      return;
    }

    if (event !== 'completed') {
      return;
    }

    let cancelled = false;
    let timer: number | undefined;
    let polls = 0;

    const load = async () => {
      try {
        const response = await getIncidentNotifications(incidentId, role);
        if (cancelled) {
          return;
        }

        if (!Array.isArray(response?.notifications)) {
          setMessage(FINISH_TOAST_MESSAGES.neutral);
          return;
        }

        setMessage(completedMessage(response.notifications));

        if (
          !notificationsSettled(response.notifications) &&
          polls < NOTIFICATIONS_MAX_POLLS
        ) {
          polls += 1;
          timer = window.setTimeout(() => void load(), NOTIFICATIONS_POLL_MS);
        }
      } catch {
        if (!cancelled) {
          setMessage(FINISH_TOAST_MESSAGES.neutral);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [incidentId, role, incidentStatus, visitStatus]);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timer = window.setTimeout(
      () => setMessage(null),
      FINISH_TOAST_DURATION_MS,
    );

    return () => window.clearTimeout(timer);
  }, [message]);

  return message;
}
