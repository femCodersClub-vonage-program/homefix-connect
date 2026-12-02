import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { IncidentDetailData } from '../api/incidents.js';
import type { Notification } from '../api/manager.js';
import { makeIncidentFixture } from '../test/fixtures/incident.js';
import { makeNotificationFixture } from '../test/fixtures/notification.js';
import ManagerView, {
  CANCELLED_VISIT_REASON,
  CLOSE_SUCCESS_TOAST,
  NOT_READY_REASON,
} from './ManagerView.js';

const READY_INCIDENT = makeIncidentFixture({
  status: 'VIDEO_COMPLETED',
  visit: {
    id: 'visit_demo',
    scheduledAt: '2026-11-17T10:00:00.000Z',
    status: 'COMPLETED',
    completedAt: '2026-11-17T10:30:00.000Z',
    videoSession: { id: 'vs_demo', status: 'ENDED' },
  },
});

type MockApiOptions = {
  incident?: IncidentDetailData;
  incidentStatus?: number;
  notifications?: Notification[];
  closeStatus?: number;
};

function jsonResponse(status: number, body: unknown) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function mockApi({
  incident = READY_INCIDENT,
  incidentStatus = 200,
  notifications = [],
  closeStatus = 200,
}: MockApiOptions = {}) {
  let closed = false;

  const fetchMock = vi.fn().mockImplementation((url: string) => {
    if (url.endsWith('/close')) {
      if (closeStatus === 200) {
        closed = true;
        return jsonResponse(200, { status: 'closed' });
      }
      return jsonResponse(closeStatus, { error: 'Report not ready' });
    }

    if (url.endsWith('/notifications')) {
      return jsonResponse(200, { notifications });
    }

    return jsonResponse(
      incidentStatus,
      closed ? { ...incident, status: 'CLOSED' } : incident,
    );
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage(incidentId = 'inc_demo') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ManagerView incidentId={incidentId} />
    </QueryClientProvider>,
  );
}

const MANAGER_HEADERS = expect.objectContaining({
  headers: expect.objectContaining({
    'X-User-Id': 'usr_manager_demo',
    'X-User-Role': 'MANAGER',
  }),
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ManagerView', () => {
  it('muestra la incidencia y las notificaciones con cabeceras de gestora', async () => {
    const fetchMock = mockApi({
      notifications: [
        makeNotificationFixture(),
        makeNotificationFixture({
          id: 'notif_manager',
          recipient: {
            id: 'usr_manager_demo',
            name: 'Gestora Demo',
            role: 'MANAGER',
          },
          status: 'FAILED',
          deliveredAt: null,
          error: 'Non White-listed Destination',
        }),
      ],
    });

    renderPage();

    expect(
      await screen.findByRole('heading', { name: /fuga de agua/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Vista de gestora')).toBeInTheDocument();
    expect(screen.getByText('Estado: Vídeo completado')).toBeInTheDocument();
    expect(screen.getByText(/Completada el/)).toBeInTheDocument();
    expect(screen.getByText('Sesión de vídeo: Finalizada')).toBeInTheDocument();

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Inquilina Demo')).toBeInTheDocument();
    expect(
      within(table).getByRole('cell', { name: 'Entregado' }),
    ).toBeInTheDocument();
    expect(within(table).getByText('Gestora')).toBeInTheDocument();
    expect(within(table).getByText('Fallido')).toBeInTheDocument();
    expect(
      within(table).getByText('Non White-listed Destination'),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo',
      MANAGER_HEADERS,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/notifications',
      MANAGER_HEADERS,
    );
  });

  it('avisa cuando todavía no hay SMS', async () => {
    mockApi({ notifications: [] });

    renderPage();

    expect(
      await screen.findByText('Todavía no se ha enviado ningún SMS.'),
    ).toBeInTheDocument();
  });

  it('deshabilita el cierre mientras la visita no está completada', async () => {
    mockApi({ incident: makeIncidentFixture() });

    renderPage();

    expect(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    ).toBeDisabled();
    expect(screen.getByText(NOT_READY_REASON)).toBeInTheDocument();
  });

  it('explica que no se puede cerrar si la visita no se completó', async () => {
    mockApi({
      incident: makeIncidentFixture({
        status: 'VIDEO_COMPLETED',
        visit: {
          id: 'visit_demo',
          scheduledAt: '2026-11-17T10:00:00.000Z',
          status: 'CANCELLED',
          videoSession: { id: 'vs_demo', status: 'ENDED' },
        },
      }),
    });

    renderPage();

    expect(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    ).toBeDisabled();
    expect(screen.getByText(CANCELLED_VISIT_REASON)).toBeInTheDocument();
  });

  it('cierra la incidencia tras confirmar', async () => {
    const fetchMock = mockApi();

    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    );
    expect(
      screen.getByText(/¿Seguro que quieres cerrar la incidencia\?/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cierre' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      CLOSE_SUCCESS_TOAST,
    );
    expect(await screen.findByText('Incidencia cerrada')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cerrar incidencia' }),
    ).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/close',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'X-User-Id': 'usr_manager_demo',
          'X-User-Role': 'MANAGER',
        }),
      }),
    );
  });

  it('cancelar la confirmación no llama al backend', async () => {
    const fetchMock = mockApi();

    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(
      screen.getByRole('button', { name: 'Cerrar incidencia' }),
    ).toBeEnabled();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith('/close')),
    ).toBe(false);
  });

  it('muestra el 409 del cierre en un toast', async () => {
    mockApi({ closeStatus: 409 });

    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cierre' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El informe aún no está listo: la visita no está completada.',
    );
  });

  it('muestra el 403 del cierre en un toast', async () => {
    mockApi({ closeStatus: 403 });

    renderPage();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Cerrar incidencia' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cierre' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No eres la gestora asignada a esta incidencia.',
    );
  });

  it('muestra «Incidencia cerrada» si ya estaba cerrada', async () => {
    mockApi({ incident: { ...READY_INCIDENT, status: 'CLOSED' } });

    renderPage();

    expect(await screen.findByText('Incidencia cerrada')).toBeInTheDocument();
    expect(screen.getByText('Estado: Cerrada')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cerrar incidencia' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el 403 al cargar', async () => {
    mockApi({ incidentStatus: 403 });

    renderPage();

    expect(
      await screen.findByText('No tienes permiso para ver esta incidencia.'),
    ).toBeInTheDocument();
  });

  it('muestra el 404 al cargar', async () => {
    mockApi({ incidentStatus: 404 });

    renderPage('inc_no_existe');

    expect(
      await screen.findByText('Incidencia no encontrada'),
    ).toBeInTheDocument();
  });
});
