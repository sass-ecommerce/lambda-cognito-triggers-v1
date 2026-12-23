import { usersRepo } from '../../src/data/users.repository';
import { syncUser } from '../../src/shared/sync-user';
import { profile, USER_ID } from '../support/mocks';

jest.mock('../../src/data/users.repository', () =>
  jest.requireActual('../support/mocks').repositoryModule(),
);

const repo = jest.mocked(usersRepo);
const NOW = '2026-03-01T00:00:00.000Z';

beforeEach(() => jest.resetAllMocks());

it('email nuevo: crea el usuario con un UUID nuevo, activo y con las fechas de ahora', async () => {
  repo.findUserIdByEmail.mockResolvedValue(null);
  repo.create.mockResolvedValue(true);

  const result = await syncUser(profile(), NOW);

  expect(result.outcome).toBe('created');
  expect(result.userId).toMatch(/^[0-9a-f-]{36}$/);
  expect(repo.create).toHaveBeenCalledWith({
    userId: result.userId,
    sub: 'sub-1',
    email: 'ana@example.com',
    firstName: 'Ana',
    lastName: 'Pérez',
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
  });
});

it('email reservado: reactiva el mismo userId con el sub y los nombres nuevos', async () => {
  repo.findUserIdByEmail.mockResolvedValue(USER_ID);
  repo.reactivate.mockResolvedValue(true);

  const result = await syncUser(profile({ sub: 'sub-2' }), NOW);

  expect(result).toEqual({ userId: USER_ID, outcome: 'reactivated' });
  expect(repo.reactivate).toHaveBeenCalledWith(USER_ID, profile({ sub: 'sub-2' }), NOW);
  expect(repo.create).not.toHaveBeenCalled();
});

it('reserva sin perfil: crea el perfil con el userId de la reserva', async () => {
  repo.findUserIdByEmail.mockResolvedValue(USER_ID);
  repo.reactivate.mockResolvedValue(false);
  repo.createProfile.mockResolvedValue(true);

  await expect(syncUser(profile(), NOW)).resolves.toEqual({ userId: USER_ID, outcome: 'created' });
  expect(repo.createProfile).toHaveBeenCalledWith(expect.objectContaining({ userId: USER_ID }));
});

it('otro registro reservó el email entre medio: reintenta como usuario existente', async () => {
  repo.findUserIdByEmail.mockResolvedValueOnce(null).mockResolvedValueOnce(USER_ID);
  repo.create.mockResolvedValue(false);
  repo.reactivate.mockResolvedValue(true);

  await expect(syncUser(profile(), NOW)).resolves.toEqual({
    userId: USER_ID,
    outcome: 'reactivated',
  });
});

it('si después de reintentar sigue en conflicto, falla', async () => {
  repo.findUserIdByEmail.mockResolvedValue(null);
  repo.create.mockResolvedValue(false);

  await expect(syncUser(profile(), NOW)).rejects.toThrow('sub-1');
  expect(repo.create).toHaveBeenCalledTimes(2);
});
