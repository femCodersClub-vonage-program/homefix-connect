import { getJson } from './client.js';
import type { components } from './generated/openapi.js';
import { userHeaders, type UserRole } from './incidents.js';

type Schemas = components['schemas'];

export type IncidentNotification = Schemas['Notification'];
export type IncidentNotificationList = Schemas['NotificationList'];

// E4-01: inquilina y técnica consultan los SMS de su incidencia (E3-01 permite
// a cualquier participante) para que el toast diga lo que pasó de verdad.
export function getIncidentNotifications(
  incidentId: string,
  role: UserRole,
): Promise<IncidentNotificationList> {
  return getJson<IncidentNotificationList>(
    `/api/incidents/${encodeURIComponent(incidentId)}/notifications`,
    { headers: userHeaders(role) },
  );
}
