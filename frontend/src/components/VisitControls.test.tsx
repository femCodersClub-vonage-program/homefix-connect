import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  IncidentDetailData,
  VisitStatus,
} from '../api/incidents.js';
import { makeIncidentFixture } from '../test/fixtures/incident.js';
import { VisitControls } from './VisitControls.js';

function incidentWithVisit(
  visitStatus: VisitStatus,
  overrides: Partial<IncidentDetailData> = {},
): IncidentDetailData {
  const base = makeIncidentFixture();

  return makeIncidentFixture({
    ...overrides,
    visit: base.visit ? { ...base.visit, status: visitStatus } : null,
  });
}

function renderControls(incident: IncidentDetailData) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <VisitControls incident={incident} />
    </QueryClientProvider>,
  );
}

function mockStatusApi(
  responseStatus = 200,
  body: unknown = { status: 'not_completed' },
) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: responseStatus >= 200 && responseStatus < 300,
    status: responseStatus,
    json: async () => body,
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function mockPendingStatusApi() {
  const fetchMock = vi.fn().mockReturnValue(new Promise<never>(() => undefined));

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('VisitControls · visibilidad', () => {
  it('muestra Finalizar y No completada con visita Agendada', () => {
    renderControls(incidentWithVisit('CONFIRMED'));

    expect(
      screen.getByRole('button', { name: /finalizar visita/i }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /^no completada$/i }),
    ).toBeEnabled();
  });

  it('muestra Marcar como No completada con visita Completada', () => {
    renderControls(
      incidentWithVisit('COMPLETED', { status: 'VIDEO_COMPLETED' }),
    );

    expect(
      screen.getByRole('button', { name: /marcar como no completada/i }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: /finalizar visita/i }),
    ).not.toBeInTheDocument();
  });

  it('muestra Marcar como Completada con visita No completada', () => {
    renderControls(incidentWithVisit('CANCELLED'));

    expect(
      screen.getByRole('button', { name: /marcar como completada/i }),
    ).toBeEnabled();
  });

  it('no muestra acciones con visita Pendiente', () => {
    const { container } = renderControls(incidentWithVisit('PENDING'));

    expect(container).toBeEmptyDOMElement();
  });

  it('no muestra acciones con incidencia Cerrada', () => {
    const { container } = renderControls(
      incidentWithVisit('CONFIRMED', { status: 'CLOSED' }),
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('VisitControls · acciones', () => {
  it('finaliza la visita sin confirmación', async () => {
    const fetchMock = mockStatusApi(200, { status: 'completed' });
    renderControls(incidentWithVisit('CONFIRMED'));

    fireEvent.click(
      screen.getByRole('button', { name: /finalizar visita/i }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/visit-status',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'X-User-Id': 'usr_technician_demo',
          'X-User-Role': 'TECHNICIAN',
        }),
        body: JSON.stringify({ status: 'COMPLETED' }),
      }),
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('pide confirmación antes de marcar No completada y no llama si se cancela', () => {
    const fetchMock = mockStatusApi();
    renderControls(incidentWithVisit('CONFIRMED'));

    fireEvent.click(
      screen.getByRole('button', { name: /^no completada$/i }),
    );

    expect(screen.getByText(/no se enviarán notificaciones/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));

    expect(screen.queryByText(/no se enviarán notificaciones/i)).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('marca No completada tras confirmar y muestra el aviso local', async () => {
    const fetchMock = mockStatusApi(200, { status: 'not_completed' });
    renderControls(incidentWithVisit('CONFIRMED'));

    fireEvent.click(
      screen.getByRole('button', { name: /^no completada$/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        /visita marcada como no completada/i,
      ),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/visit-status',
      expect.objectContaining({
        body: JSON.stringify({ status: 'CANCELLED' }),
      }),
    );
  });

  it('corrige Completada a No completada con confirmación', async () => {
    const fetchMock = mockStatusApi(200, { status: 'not_completed' });
    renderControls(
      incidentWithVisit('COMPLETED', { status: 'VIDEO_COMPLETED' }),
    );

    fireEvent.click(
      screen.getByRole('button', { name: /marcar como no completada/i }),
    );
    expect(screen.getByText(/no se pueden retirar/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/visit-status',
      expect.objectContaining({
        body: JSON.stringify({ status: 'CANCELLED' }),
      }),
    );
  });

  it('corrige No completada a Completada con confirmación', async () => {
    const fetchMock = mockStatusApi(200, { status: 'completed' });
    renderControls(incidentWithVisit('CANCELLED'));

    fireEvent.click(
      screen.getByRole('button', { name: /marcar como completada/i }),
    );
    expect(screen.getByText(/se enviarán las notificaciones/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/visit-status',
      expect.objectContaining({
        body: JSON.stringify({ status: 'COMPLETED' }),
      }),
    );
  });

  it('deshabilita y muestra Guardando… mientras la mutation está pendiente', async () => {
    mockPendingStatusApi();
    renderControls(incidentWithVisit('CONFIRMED'));

    fireEvent.click(
      screen.getByRole('button', { name: /finalizar visita/i }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /guardando/i }),
      ).toBeDisabled(),
    );
  });
});

describe('VisitControls · errores', () => {
  it.each([
    [403, /no eres la técnica asignada/i],
    [404, /incidencia no encontrada/i],
    [409, /incidencia está cerrada o no hay sesión/i],
    [500, /no se pudo actualizar la visita/i],
  ])('muestra el error de la API con %i', async (status, message) => {
    mockStatusApi(status, { error: 'Error de prueba' });
    renderControls(incidentWithVisit('CONFIRMED'));

    fireEvent.click(
      screen.getByRole('button', { name: /finalizar visita/i }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });
});
