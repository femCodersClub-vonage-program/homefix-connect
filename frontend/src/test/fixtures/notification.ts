import type { Notification } from '../../api/manager.js';

export function makeNotificationFixture(
  overrides: Partial<Notification> = {},
): Notification {
  return {
    id: 'notif_tenant',
    recipient: { id: 'usr_tenant_demo', name: 'Inquilina Demo', role: 'TENANT' },
    channel: 'SMS',
    status: 'DELIVERED',
    template: 'post_visit',
    sentAt: '2026-12-02T10:00:00.000Z',
    deliveredAt: '2026-12-02T10:00:05.000Z',
    error: null,
    ...overrides,
  };
}
