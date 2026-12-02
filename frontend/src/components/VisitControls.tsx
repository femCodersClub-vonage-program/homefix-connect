import { useEffect, useState } from 'react';

import { HttpError } from '../api/client.js';
import type {
  IncidentDetailData,
  VisitStatusChange,
} from '../api/incidents.js';
import { useVisitStatus } from '../hooks/useVisitStatus.js';

const NOTICE_DURATION_MS = 5_000;

type Confirmation = {
  status: VisitStatusChange;
  message: string;
};

function confirmationFor(
  currentStatus: NonNullable<IncidentDetailData['visit']>['status'],
  nextStatus: VisitStatusChange,
): Confirmation {
  if (nextStatus === 'COMPLETED') {
    return {
      status: nextStatus,
      message:
        'La visita pasará a Completada y se enviarán las notificaciones. ¿Quieres continuar?',
    };
  }

  if (currentStatus === 'COMPLETED') {
    return {
      status: nextStatus,
      message:
        'Los SMS ya enviados no se pueden retirar. La visita pasará a No completada. ¿Quieres continuar?',
    };
  }

  return {
    status: nextStatus,
    message:
      'La visita pasará a No completada. No se enviarán notificaciones. ¿Quieres continuar?',
  };
}

function errorMessage(error: Error): string {
  if (error instanceof HttpError) {
    if (error.status === 403) {
      return 'No eres la técnica asignada a esta incidencia.';
    }

    if (error.status === 404) {
      return 'Incidencia no encontrada.';
    }

    if (error.status === 409) {
      return 'No se pudo cambiar la visita: la incidencia está cerrada o no hay sesión de vídeo.';
    }
  }

  return 'No se pudo actualizar la visita.';
}

export function VisitControls({
  incident,
}: {
  incident: IncidentDetailData;
}) {
  const mutation = useVisitStatus(incident.id);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => setNotice(null), NOTICE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [notice]);

  const visitStatus = incident.visit?.status;

  if (
    !incident.visit ||
    incident.status === 'CLOSED' ||
    visitStatus === 'PENDING'
  ) {
    return null;
  }

  function start(nextStatus: VisitStatusChange, message?: string) {
    setNotice(null);
    mutation.reset();

    if (message) {
      setConfirmation({ status: nextStatus, message });
      return;
    }

    setConfirmation(null);
    mutation.mutate(nextStatus);
  }

  function confirm() {
    if (!confirmation) {
      return;
    }

    setConfirmation(null);
    mutation.mutate(confirmation.status, {
      onSuccess: (response) => {
        if (response.status === 'not_completed') {
          setNotice('Visita marcada como no completada.');
        }
      },
    });
  }

  function cancelConfirmation() {
    setConfirmation(null);
  }

  if (mutation.isPending) {
    return (
      <div className="visit-actions">
        <button type="button" disabled>
          Guardando…
        </button>
      </div>
    );
  }

  return (
    <div className="visit-actions">
      {mutation.isError ? (
        <p className="toast toast--error" role="alert" aria-live="assertive">
          {errorMessage(mutation.error)}
        </p>
      ) : null}

      {notice ? (
        <p className="toast" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}

      {confirmation ? (
        <div className="confirm">
          <p>{confirmation.message}</p>
          <button type="button" onClick={cancelConfirmation}>
            Cancelar
          </button>{' '}
          <button type="button" onClick={confirm}>
            Confirmar
          </button>
        </div>
      ) : visitStatus === 'CONFIRMED' ? (
        <>
          <button
            type="button"
            onClick={() => start('COMPLETED')}
          >
            Finalizar visita
          </button>{' '}
          <button
            type="button"
            onClick={() => start('CANCELLED', confirmationFor(visitStatus, 'CANCELLED').message)}
          >
            No completada
          </button>
        </>
      ) : visitStatus === 'COMPLETED' ? (
        <button
          type="button"
          onClick={() => start('CANCELLED', confirmationFor(visitStatus, 'CANCELLED').message)}
        >
          Marcar como No completada
        </button>
      ) : visitStatus === 'CANCELLED' ? (
        <button
          type="button"
          onClick={() => start('COMPLETED', confirmationFor(visitStatus, 'COMPLETED').message)}
        >
          Marcar como Completada
        </button>
      ) : null}
    </div>
  );
}
