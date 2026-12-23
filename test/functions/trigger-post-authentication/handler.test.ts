import type { PostAuthenticationTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../../src/data/cognito.users';
import { handler } from '../../../src/functions/trigger-post-authentication/handler';
import { syncUser } from '../../../src/shared/sync-user';
import { POOL_ID, silenceConsole, triggerEvent, USER_ID } from '../../support/mocks';

jest.mock('../../../src/data/cognito.users', () =>
  jest.requireActual('../../support/mocks').identityModule(),
);
jest.mock('../../../src/shared/sync-user', () => ({ syncUser: jest.fn() }));

const sync = jest.mocked(syncUser);
const idp = jest.mocked(identityProvider);
const GOOGLE = 'Google_1234567890';
const attrs = { sub: 'sub-g', email: 'ana@gmail.com', given_name: 'Ana', family_name: 'Pérez' };
const event = (userAttributes: Record<string, string> = attrs) =>
  triggerEvent<PostAuthenticationTriggerEvent>(
    'PostAuthentication_Authentication',
    GOOGLE,
    userAttributes,
  );

beforeEach(() => {
  jest.resetAllMocks();
  silenceConsole();
});

it('primer login con Google: crea o reactiva el usuario y guarda custom:id', async () => {
  sync.mockResolvedValue({ userId: USER_ID, outcome: 'created' });
  const e = event();

  await expect(handler(e)).resolves.toBe(e);
  expect(sync).toHaveBeenCalledWith({
    sub: 'sub-g',
    email: 'ana@gmail.com',
    firstName: 'Ana',
    lastName: 'Pérez',
  });
  expect(idp.setUserId).toHaveBeenCalledWith(POOL_ID, GOOGLE, USER_ID);
});

it('con custom:id no hace nada (es el caso de casi todos los logins)', async () => {
  await handler(event({ ...attrs, 'custom:id': USER_ID }));
  expect(sync).not.toHaveBeenCalled();
  expect(idp.setUserId).not.toHaveBeenCalled();
});

it('no bloquea el login si falla', async () => {
  sync.mockRejectedValue(new Error('dynamo down'));
  const e = event();
  await expect(handler(e)).resolves.toBe(e);

  sync.mockResolvedValue({ userId: USER_ID, outcome: 'created' });
  idp.setUserId.mockRejectedValue(new Error('cognito down'));
  await expect(handler(e)).resolves.toBe(e);

  await expect(handler(event({ sub: 'sub-g' }))).resolves.toBeDefined();
});
