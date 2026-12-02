import { getJson, postJson } from './client.js';
import type { components } from './generated/openapi.js';
import type { IncidentDetailData } from './incidents.js';

type Schemas = components['schemas'];

export type Notification = Schemas['Notification'];
export type NotificationList = Schemas['NotificationList'];
export type NotificationStatus = Schemas['NotificationStatus'];
export type CloseIncidentResponse = Schemas['CloseIncidentResponse'];
export type VideoSessionStatus = Schemas['VideoSessionStatus'];

// E3-03: la gestora de demo del seed. Tipos y cabeceras propios para no tocar
// api/incidents.ts (decisión Q1 de specs/features/E3-03-manager-view).
export const MANAGER_DEMO_USER_ID = 'usr_manager_demo';

export function managerHeaders(): Record<string, string> {
  return {
    'X-User-Id': MANAGER_DEMO_USER_ID,
    'X-User-Role': 'MANAGER',
  };
}

function incidentPath(incidentId: string): string {
  return `/api/incidents/${encodeURIComponent(incidentId)}`;
}

export function getManagerIncident(
  incidentId: string,
): Promise<IncidentDetailData> {
  return getJson<IncidentDetailData>(incidentPath(incidentId), {
    headers: managerHeaders(),
  });
}

export function getNotifications(
  incidentId: string,
): Promise<NotificationList> {
  return getJson<NotificationList>(`${incidentPath(incidentId)}/notifications`, {
    headers: managerHeaders(),
  });
}

export function closeIncident(
  incidentId: string,
): Promise<CloseIncidentResponse> {
  return postJson<CloseIncidentResponse, Record<string, never>>(
    `${incidentPath(incidentId)}/close`,
    {},
    { headers: managerHeaders() },
  );
}
