import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { IncidentDetailData, UserRole } from '../api/incidents.js';
import type { IncidentNotification } from '../api/notifications.js';
import { FINISH_TOAST_MESSAGES } from '../lib/finishToast.js';
import { makeIncidentFixture } from '../test/fixtures/incident.js';
import { makeNotificationFixture } from '../test/fixtures/notification.js';
import {
  FINISH_TOAST_DURATION_MS,
  NOTIFICATIONS_POLL_MS,
  useFinishToast,
} from './useFinishToast.js';

const base = makeIncidentFixture();

function incidentWith(
  status: IncidentDetailData['status'],
  visitStatus: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED',
): IncidentDetailData {
  return makeIncidentFixture({
    status,
    visit: base.visit ? { ...base.visit, status: visitStatus } : null,
  });
}

const ASSIGNED = incidentWith('VISIT_ASSIGNED', 'CONFIRMED');
const COMPLETED = incidentWith('VIDEO_COMPLETED', 'COMPLETED');

function mockNotifications(...responses: Array<IncidentNotification[] | 'error'>) {
  let call = 0;
  const fetchMock = vi.fn(() => {
    const response = responses[Math.min(call, responses.length - 1)];
    call += 1;

    if (response === 'error') {
      return Promise.resolve({ ok: false, status: 500, json: async () => ({}) });
    }

    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({ notifications: response }),
    });
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderToast(initial: IncidentDetailData, role: UserRole = 'TENANT') {
  return renderHook(
    ({ incident }: { incident: IncidentDetailData }) =>
      useFinishToast('inc_demo', role, incident),
    { initialProps: { incident: initial } },
  );
}

async function flush(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useFinishToast', () => {
  it('no muestra nada en la primera lectura', async () => {
    vi.useFakeTimers();
    const fetchMock = mockNotifications([]);
    const { result } = renderToast(COMPLETED);

    await flush();

    expect(result.current).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('completada con todo entregado → «Notificaciones enviadas» y se oculta a los 5 s', async () => {
    vi.useFakeTimers();
    const fetchMock = mockNotifications([
      makeNotificationFixture(),
      makeNotificationFixture({ id: 'n2' }),
    ]);
    const { result, rerender } = renderToast(ASSIGNED);

    rerender({ incident: COMPLETED });
    await flush();

    expect(result.current).toBe(FINISH_TOAST_MESSAGES.delivered);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/inc_demo/notifications',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-User-Role': 'TENANT' }),
      }),
    );

    await flush(FINISH_TOAST_DURATION_MS);
    expect(result.current).toBeNull();
  });

  it('completada con alguna fallida → «Algunas notificaciones no se pudieron enviar»', async () => {
    vi.useFakeTimers();
    mockNotifications([
      makeNotificationFixture(),
      makeNotificationFixture({ id: 'n2', status: 'FAILED' }),
    ]);
    const { result, rerender } = renderToast(ASSIGNED, 'TECHNICIAN');

    rerender({ incident: COMPLETED });
    await flush();

    expect(result.current).toBe(FINISH_TOAST_MESSAGES.someFailed);
  });

  it('si los SMS siguen en cola, avisa y se actualiza cuando se entregan', async () => {
    vi.useFakeTimers();
    const fetchMock = mockNotifications(
      [makeNotificationFixture({ status: 'QUEUED', deliveredAt: null })],
      [makeNotificationFixture()],
    );
    const { result, rerender } = renderToast(ASSIGNED);

    rerender({ incident: COMPLETED });
    await flush();
    expect(result.current).toBe(FINISH_TOAST_MESSAGES.sending);

    await flush(NOTIFICATIONS_POLL_MS);
    expect(result.current).toBe(FINISH_TOAST_MESSAGES.delivered);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('si no se pueden consultar las notificaciones → mensaje neutro', async () => {
    vi.useFakeTimers();
    mockNotifications('error');
    const { result, rerender } = renderToast(ASSIGNED);

    rerender({ incident: COMPLETED });
    await flush();

    expect(result.current).toBe(FINISH_TOAST_MESSAGES.neutral);
  });

  it('no completada → aviso sin consultar notificaciones', async () => {
    vi.useFakeTimers();
    const fetchMock = mockNotifications([]);
    const { result, rerender } = renderToast(ASSIGNED);

    rerender({ incident: incidentWith('VISIT_ASSIGNED', 'CANCELLED') });
    await flush();

    expect(result.current).toBe(FINISH_TOAST_MESSAGES.notCompleted);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('incidencia cerrada → «Incidencia cerrada.»', async () => {
    vi.useFakeTimers();
    mockNotifications([]);
    const { result, rerender } = renderToast(COMPLETED);

    rerender({ incident: incidentWith('CLOSED', 'COMPLETED') });
    await flush();

    expect(result.current).toBe(FINISH_TOAST_MESSAGES.closed);
  });
});
