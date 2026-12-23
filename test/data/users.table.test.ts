import { fromItem, toEmailItem, toUserItem } from '../../src/data/users.table';
import { user } from '../support/mocks';

// CONTRATO con lambda-users-v1 (dueño de la tabla): debe ser idéntico a su
// test/data/users.table.test.ts. Si allá cambia, se cambia aquí y la copia de
// src/data/users.table.ts.

it('formato exacto del usuario', () => {
  expect(toUserItem(user())).toEqual({
    pk: 'USER#3f1e2d4c-5b6a-4789-8abc-def012345678',
    sk: 'PROFILE',
    entity: 'USER',
    userId: '3f1e2d4c-5b6a-4789-8abc-def012345678',
    sub: 'sub-1',
    email: 'ana@example.com',
    firstName: 'Ana',
    lastName: 'Pérez',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
});

it('formato exacto de la reserva del email (minúsculas, sin espacios)', () => {
  expect(toEmailItem(user({ email: ' Ana@Example.COM ' }))).toEqual({
    pk: 'EMAIL#ana@example.com',
    sk: 'EMAIL',
    entity: 'EMAIL',
    email: 'ana@example.com',
    userId: '3f1e2d4c-5b6a-4789-8abc-def012345678',
    createdAt: '2026-01-01T00:00:00.000Z',
  });
});

it('ida y vuelta, y solo convierte ítems de usuario', () => {
  const deleted = user({ deletedAt: '2026-02-01T00:00:00.000Z', isActive: false });
  expect(fromItem(toUserItem(deleted))).toEqual(deleted);
  expect(fromItem(toUserItem(user()))).toEqual(user());
  expect(fromItem(toEmailItem(user()) as never)).toBeNull();
  expect(fromItem(undefined)).toBeNull();
});
