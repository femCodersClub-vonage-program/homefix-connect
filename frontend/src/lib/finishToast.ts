import type { IncidentStatus, VisitStatus } from '../api/incidents.js';
import type { IncidentNotification } from '../api/notifications.js';

// E4-01 · Toast veraz: textos de la issue #76.
export const FINISH_TOAST_MESSAGES = {
  delivered: 'Visita finalizada. Notificaciones enviadas.',
  someFailed:
    'Visita finalizada. Algunas notificaciones no se pudieron enviar.',
  sending: 'Visita finalizada. Las notificaciones se están enviando.',
  notCompleted:
    'Visita marcada como no completada. No se enviaron notificaciones.',
  closed: 'Incidencia cerrada.',
  neutral: 'Visita finalizada.',
} as const;

export type FinishEvent = 'completed' | 'not_completed' | 'closed';

export type FinishSnapshot = {
  incidentStatus: IncidentStatus;
  visitStatus: VisitStatus | null;
};

function isDone(snapshot: FinishSnapshot): boolean {
  if (snapshot.visitStatus === 'COMPLETED') {
    return true;
  }

  // Sin E1-04 la visita podía quedarse CONFIRMED con la incidencia completada.
  return (
    snapshot.incidentStatus === 'VIDEO_COMPLETED' &&
    snapshot.visitStatus !== 'CANCELLED'
  );
}

/**
 * Qué ha pasado entre dos lecturas de la incidencia. La primera lectura
 * (`previous` undefined) nunca dispara nada: no se avisa de algo que ya
 * estaba así al abrir la página.
 */
export function detectFinishEvent(
  previous: FinishSnapshot | undefined,
  next: FinishSnapshot,
): FinishEvent | null {
  if (!previous) {
    return null;
  }

  if (next.incidentStatus === 'CLOSED') {
    return previous.incidentStatus === 'CLOSED' ? null : 'closed';
  }

  if (next.visitStatus === 'CANCELLED') {
    return previous.visitStatus === 'CANCELLED' ? null : 'not_completed';
  }

  return isDone(next) && !isDone(previous) ? 'completed' : null;
}

/** Todas entregadas o alguna fallida: el estado ya no va a cambiar. */
export function notificationsSettled(
  notifications: IncidentNotification[],
): boolean {
  return (
    notifications.some((notification) => notification.status === 'FAILED') ||
    (notifications.length > 0 &&
      notifications.every((notification) => notification.status === 'DELIVERED'))
  );
}

export function completedMessage(
  notifications: IncidentNotification[],
): string {
  if (notifications.some((notification) => notification.status === 'FAILED')) {
    return FINISH_TOAST_MESSAGES.someFailed;
  }

  if (
    notifications.length > 0 &&
    notifications.every((notification) => notification.status === 'DELIVERED')
  ) {
    return FINISH_TOAST_MESSAGES.delivered;
  }

  return FINISH_TOAST_MESSAGES.sending;
}
