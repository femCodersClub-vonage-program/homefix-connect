import { describe, expect, it } from 'vitest';

import { makeNotificationFixture } from '../test/fixtures/notification.js';
import {
  completedMessage,
  detectFinishEvent,
  FINISH_TOAST_MESSAGES,
  notificationsSettled,
  type FinishSnapshot,
} from './finishToast.js';

const assigned: FinishSnapshot = {
  incidentStatus: 'VISIT_ASSIGNED',
  visitStatus: 'CONFIRMED',
};
const completed: FinishSnapshot = {
  incidentStatus: 'VIDEO_COMPLETED',
  visitStatus: 'COMPLETED',
};
const cancelled: FinishSnapshot = {
  incidentStatus: 'VISIT_ASSIGNED',
  visitStatus: 'CANCELLED',
};
const closed: FinishSnapshot = {
  incidentStatus: 'CLOSED',
  visitStatus: 'COMPLETED',
};

describe('detectFinishEvent', () => {
  it('no avisa en la primera lectura', () => {
    expect(detectFinishEvent(undefined, completed)).toBeNull();
    expect(detectFinishEvent(undefined, closed)).toBeNull();
  });

  it('detecta la visita completada', () => {
    expect(detectFinishEvent(assigned, completed)).toBe('completed');
  });

  it('trata VIDEO_COMPLETED con visita confirmada como completada', () => {
    expect(
      detectFinishEvent(assigned, {
        incidentStatus: 'VIDEO_COMPLETED',
        visitStatus: 'CONFIRMED',
      }),
    ).toBe('completed');
  });

  it('detecta la visita no completada y la corrección desde completada', () => {
    expect(detectFinishEvent(assigned, cancelled)).toBe('not_completed');
    expect(detectFinishEvent(completed, cancelled)).toBe('not_completed');
  });

  it('detecta la corrección de No completada a Completada', () => {
    expect(
      detectFinishEvent(
        { incidentStatus: 'VIDEO_COMPLETED', visitStatus: 'CANCELLED' },
        completed,
      ),
    ).toBe('completed');
  });

  it('detecta el cierre de la incidencia', () => {
    expect(detectFinishEvent(completed, closed)).toBe('closed');
  });

  it('no repite el aviso si nada cambia', () => {
    expect(detectFinishEvent(completed, completed)).toBeNull();
    expect(detectFinishEvent(cancelled, cancelled)).toBeNull();
    expect(detectFinishEvent(closed, closed)).toBeNull();
    expect(detectFinishEvent(assigned, assigned)).toBeNull();
  });
});

describe('completedMessage y notificationsSettled', () => {
  it('todas entregadas → «Notificaciones enviadas»', () => {
    const list = [
      makeNotificationFixture(),
      makeNotificationFixture({ id: 'n2' }),
    ];

    expect(completedMessage(list)).toBe(FINISH_TOAST_MESSAGES.delivered);
    expect(notificationsSettled(list)).toBe(true);
  });

  it('alguna fallida → «Algunas notificaciones no se pudieron enviar»', () => {
    const list = [
      makeNotificationFixture(),
      makeNotificationFixture({ id: 'n2', status: 'FAILED' }),
    ];

    expect(completedMessage(list)).toBe(FINISH_TOAST_MESSAGES.someFailed);
    expect(notificationsSettled(list)).toBe(true);
  });

  it('en cola o enviadas, o sin notificaciones → «se están enviando»', () => {
    const pending = [
      makeNotificationFixture({ status: 'QUEUED', deliveredAt: null }),
      makeNotificationFixture({ id: 'n2', status: 'SUBMITTED' }),
    ];

    expect(completedMessage(pending)).toBe(FINISH_TOAST_MESSAGES.sending);
    expect(notificationsSettled(pending)).toBe(false);
    expect(completedMessage([])).toBe(FINISH_TOAST_MESSAGES.sending);
    expect(notificationsSettled([])).toBe(false);
  });
});
