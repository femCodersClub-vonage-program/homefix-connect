import { useEffect, useState } from 'react';

import { HttpError } from '../api/client.js';
import type {
  IncidentDetailData,
  IncidentStatus,
  Role,
  VisitStatus,
} from '../api/incidents.js';
import type {
  Notification,
  NotificationStatus,
  VideoSessionStatus,
} from '../api/manager.js';
import {
  useCloseIncident,
  useManagerIncident,
  useNotifications,
} from '../hooks/useManager.js';

// Mismos textos que IncidentDetail; copiados para no tocar ese fichero (D-03).
const incidentStatusLabels: Record<IncidentStatus, string> = {
  REPORTED: 'Reportada',
  VISIT_ASSIGNED: 'Visita asignada',
  VIDEO_COMPLETED: 'Vídeo completado',
  CLOSED: 'Cerrada',
};

const visitStatusLabels: Record<VisitStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

const videoSessionStatusLabels: Record<VideoSessionStatus, string> = {
  PENDING: 'Pendiente',
  ACTIVE: 'En curso',
  ENDED: 'Finalizada',
};

const notificationStatusLabels: Record<NotificationStatus, string> = {
  QUEUED: 'En cola',
  SUBMITTED: 'Enviado',
  DELIVERED: 'Entregado',
  FAILED: 'Fallido',
};

const roleLabels: Record<Role, string> = {
  TENANT: 'Inquilina',
  TECHNICIAN: 'Técnica',
  MANAGER: 'Gestora',
};

export const CLOSE_SUCCESS_TOAST = 'Incidencia cerrada correctamente.';
const TOAST_DURATION_MS = 5_000;

type Toast = { kind: 'success' | 'error'; message: string };

export const CANCELLED_VISIT_REASON =
  'La visita no se completó: no se puede cerrar.';
export const NOT_READY_REASON =
  'Se podrá cerrar cuando la técnica marque la visita como completada.';

function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date);
}

function loadErrorMessage(error: Error): string {
  if (error instanceof HttpError && error.status === 403) {
    return 'No tienes permiso para ver esta incidencia.';
  }

  if (error instanceof HttpError && error.status === 404) {
    return 'Incidencia no encontrada';
  }

  return 'No se pudo cargar la incidencia';
}

function closeErrorMessage(error: Error): string {
  if (error instanceof HttpError && error.status === 409) {
    return 'El informe aún no está listo: la visita no está completada.';
  }

  if (error instanceof HttpError && error.status === 403) {
    return 'No eres la gestora asignada a esta incidencia.';
  }

  return 'No se pudo cerrar la incidencia.';
}

function closeBlockedReason(incident: IncidentDetailData): string | null {
  if (
    incident.status === 'VIDEO_COMPLETED' &&
    incident.visit?.status === 'COMPLETED'
  ) {
    return null;
  }

  if (incident.visit?.status === 'CANCELLED') {
    return CANCELLED_VISIT_REASON;
  }

  return NOT_READY_REASON;
}

function NotificationsTable({
  notifications,
}: {
  notifications: Notification[];
}) {
  if (notifications.length === 0) {
    return <p className="muted">Todavía no se ha enviado ningún SMS.</p>;
  }

  return (
    <table className="notifications">
      <thead>
        <tr>
          <th scope="col">Destinataria</th>
          <th scope="col">Rol</th>
          <th scope="col">Estado</th>
          <th scope="col">Enviado</th>
          <th scope="col">Entregado</th>
          <th scope="col">Error</th>
        </tr>
      </thead>
      <tbody>
        {notifications.map((notification) => (
          <tr key={notification.id}>
            <td>{notification.recipient.name}</td>
            <td>{roleLabels[notification.recipient.role]}</td>
            <td>{notificationStatusLabels[notification.status]}</td>
            <td>{formatDateTime(notification.sentAt)}</td>
            <td>{formatDateTime(notification.deliveredAt)}</td>
            <td>{notification.error ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ManagerView({ incidentId }: { incidentId: string }) {
  const incident = useManagerIncident(incidentId);
  const closeMutation = useCloseIncident(incidentId);
  const isClosed =
    incident.data?.status === 'CLOSED' || closeMutation.isSuccess;
  const notifications = useNotifications(incidentId, !isClosed);
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (incident.isPending) {
    return <p>Cargando incidencia…</p>;
  }

  if (incident.isError) {
    return <p className="error">{loadErrorMessage(incident.error)}</p>;
  }

  const { data } = incident;
  const blockedReason = closeBlockedReason(data);

  function confirmClose() {
    setConfirming(false);
    closeMutation.mutate(undefined, {
      onSuccess: () =>
        setToast({ kind: 'success', message: CLOSE_SUCCESS_TOAST }),
      onError: (error) =>
        setToast({ kind: 'error', message: closeErrorMessage(error) }),
    });
  }

  return (
    <main className="app">
      {toast ? (
        <p
          className={toast.kind === 'error' ? 'toast toast--error' : 'toast'}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
        >
          {toast.message}
        </p>
      ) : null}
      <h1>{data.title}</h1>
      <p className="subtitle">Vista de gestora</p>

      <section className="card">
        <h2>Incidencia</h2>
        <p>
          Estado: {isClosed ? 'Cerrada' : incidentStatusLabels[data.status]}
        </p>
        <p>Técnica: {data.technician?.name ?? 'Sin asignar'}</p>
        {data.visit ? (
          <>
            <p>
              Visita: {formatDateTime(data.visit.scheduledAt)} ·{' '}
              {visitStatusLabels[data.visit.status]}
            </p>
            {data.visit.completedAt ? (
              <p>Completada el {formatDateTime(data.visit.completedAt)}</p>
            ) : null}
            <p>
              Sesión de vídeo:{' '}
              {data.visit.videoSession
                ? videoSessionStatusLabels[data.visit.videoSession.status]
                : 'Sin sesión'}
            </p>
          </>
        ) : (
          <p>Visita: Sin visita</p>
        )}
      </section>

      <section className="card">
        <h2>Notificaciones (SMS)</h2>
        {notifications.isPending ? (
          <p>Cargando notificaciones…</p>
        ) : notifications.isError ? (
          <p className="error">No se pudieron cargar las notificaciones.</p>
        ) : (
          <NotificationsTable
            notifications={notifications.data.notifications}
          />
        )}
      </section>

      <section className="card">
        <h2>Cierre</h2>
        {isClosed ? (
          <p className="ok">Incidencia cerrada</p>
        ) : confirming ? (
          <div className="confirm">
            <p>¿Seguro que quieres cerrar la incidencia? No se puede deshacer.</p>
            <button type="button" onClick={confirmClose}>
              Confirmar cierre
            </button>{' '}
            <button type="button" onClick={() => setConfirming(false)}>
              Cancelar
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={blockedReason !== null || closeMutation.isPending}
              onClick={() => setConfirming(true)}
            >
              {closeMutation.isPending ? 'Cerrando…' : 'Cerrar incidencia'}
            </button>
            {blockedReason ? <p className="muted">{blockedReason}</p> : null}
          </>
        )}
      </section>
    </main>
  );
}
