import type { PostConfirmationTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../../src/data/cognito.users';
import { handler } from '../../../src/functions/trigger-post-confirmation/handler';
import { syncUser } from '../../../src/shared/sync-user';
import { POOL_ID, silenceConsole, triggerEvent, USER_ID } from '../../support/mocks';

jest.mock('../../../src/data/cognito.users', () =>
  jest.requireActual('../../support/mocks').identityModule(),
);
jest.mock('../../../src/shared/sync-user', () => ({ syncUser: jest.fn() }));

const sync = jest.mocked(syncUser);
const idp = jest.mocked(identityProvider);
const attrs = { sub: 'sub-1', email: 'ana@example.com', given_name: 'Ana', family_name: 'Pérez' };
const event = (source = 'PostConfirmation_ConfirmSignUp', userAttributes = attrs) =>
  triggerEvent<PostConfirmationTriggerEvent>(source, 'ana@example.com', userAttributes);

beforeEach(() => {
  jest.resetAllMocks();
  silenceConsole();
});

it('crea el usuario y guarda custom:id', async () => {
  sync.mockResolvedValue({ userId: USER_ID, outcome: 'created' });
  const e = event();

  await expect(handler(e)).resolves.toBe(e);
  expect(sync).toHaveBeenCalledWith({
    sub: 'sub-1',
    email: 'ana@example.com',
    firstName: 'Ana',
    lastName: 'Pérez',
  });
  expect(idp.setUserId).toHaveBeenCalledWith(POOL_ID, 'ana@example.com', USER_ID);
});

it('bloquea el registro si falla la tabla o Cognito', async () => {
  sync.mockRejectedValue(new Error('dynamo down'));
  await expect(handler(event())).rejects.toThrow('dynamo down');

  sync.mockResolvedValue({ userId: USER_ID, outcome: 'created' });
  idp.setUserId.mockRejectedValue(new Error('cognito down'));
  await expect(handler(event())).rejects.toThrow('cognito down');
});

it('falla si faltan sub o email', async () => {
  await expect(handler(event(undefined, { sub: 'sub-1' } as never))).rejects.toThrow(
    'no sub or email',
  );
  expect(sync).not.toHaveBeenCalled();
});

it('ConfirmForgotPassword no toca el usuario', async () => {
  await handler(event('PostConfirmation_ConfirmForgotPassword'));
  expect(sync).not.toHaveBeenCalled();
  expect(idp.setUserId).not.toHaveBeenCalled();
});
