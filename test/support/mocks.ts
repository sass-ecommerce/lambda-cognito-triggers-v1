import type { CognitoProfile, User } from '../../src/models/user';

export const USER_ID = '3f1e2d4c-5b6a-4789-8abc-def012345678';
export const POOL_ID = 'us-east-1_TEST';

export const user = (overrides: Partial<User> = {}): User => ({
  userId: USER_ID,
  sub: 'sub-1',
  email: 'ana@example.com',
  firstName: 'Ana',
  lastName: 'Pérez',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const profile = (overrides: Partial<CognitoProfile> = {}): CognitoProfile => ({
  sub: 'sub-1',
  email: 'ana@example.com',
  firstName: 'Ana',
  lastName: 'Pérez',
  ...overrides,
});

/** Módulos de data/ para jest.mock: sin AWS ni red. */
export const repositoryModule = () => ({
  ...jest.requireActual('../../src/data/users.repository'),
  usersRepo: {
    findUserIdByEmail: jest.fn(),
    reactivate: jest.fn(),
    create: jest.fn(),
    createProfile: jest.fn(),
  },
});

export const identityModule = () => ({
  identityProvider: {
    findUsernamesByEmail: jest.fn(),
    linkProviderToUser: jest.fn(),
    setUserId: jest.fn(),
  },
});

/** Evento mínimo de un trigger de Cognito. */
export const triggerEvent = <T>(
  triggerSource: string,
  userName: string,
  userAttributes: Record<string, string>,
): T =>
  ({
    version: '1',
    region: 'us-east-1',
    userPoolId: POOL_ID,
    userName,
    triggerSource,
    callerContext: { awsSdkVersion: '1', clientId: 'client' },
    request: { userAttributes },
    response: {},
  }) as unknown as T;

export const silenceConsole = () => {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
};
