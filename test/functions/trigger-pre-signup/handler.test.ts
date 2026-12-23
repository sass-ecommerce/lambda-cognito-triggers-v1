import type { PreSignUpTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../../src/data/cognito.users';
import { handler } from '../../../src/functions/trigger-pre-signup/handler';
import { POOL_ID, silenceConsole, triggerEvent } from '../../support/mocks';

jest.mock('../../../src/data/cognito.users', () =>
  jest.requireActual('../../support/mocks').identityModule(),
);

const idp = jest.mocked(identityProvider);
const EMAIL = 'ana@example.com';
const GOOGLE = 'Google_1234567890';
// Username de una cuenta nativa: su sub (el pool usa el email como username).
const NATIVE = { username: 'e4089478-40d1-706b-c4b0-56abc68a5fc5', federated: false };
const FEDERATED = { username: 'google_999', federated: true };
const event = (source: string, userName: string, email = EMAIL) =>
  triggerEvent<PreSignUpTriggerEvent>(source, userName, email ? { email } : {});

beforeEach(() => {
  jest.resetAllMocks();
  silenceConsole();
});

it('Google con cuenta nativa del mismo email: la vincula, confirma y verifica', async () => {
  idp.findAccountsByEmail.mockResolvedValue([FEDERATED, NATIVE]);
  const result = await handler(event('PreSignUp_ExternalProvider', GOOGLE));

  expect(idp.findAccountsByEmail).toHaveBeenCalledWith(POOL_ID, EMAIL);
  expect(idp.linkProviderToUser).toHaveBeenCalledWith(POOL_ID, NATIVE.username, GOOGLE);
  expect(result.response).toMatchObject({ autoConfirmUser: true, autoVerifyEmail: true });
});

it('Google sin cuenta nativa: no vincula, pero confirma y verifica', async () => {
  idp.findAccountsByEmail.mockResolvedValue([]);
  const result = await handler(event('PreSignUp_ExternalProvider', GOOGLE));

  expect(idp.linkProviderToUser).not.toHaveBeenCalled();
  expect(result.response).toMatchObject({ autoConfirmUser: true, autoVerifyEmail: true });
});

it('registro nativo con un email que ya entró con Google: lo rechaza', async () => {
  idp.findAccountsByEmail.mockResolvedValue([NATIVE, FEDERATED]);
  await expect(handler(event('PreSignUp_SignUp', EMAIL))).rejects.toThrow('sign in with Google');
});

it('registro nativo con email libre: pasa sin cambios', async () => {
  idp.findAccountsByEmail.mockResolvedValue([]);
  const result = await handler(event('PreSignUp_SignUp', EMAIL));
  expect(result.response).toEqual({});
});

it('sin email u otros orígenes: no consulta Cognito', async () => {
  await handler(event('PreSignUp_ExternalProvider', GOOGLE, ''));
  await handler(event('PreSignUp_AdminCreateUser', EMAIL));
  expect(idp.findAccountsByEmail).not.toHaveBeenCalled();
});

it('registro nativo con una cuenta nativa previa (sin Google): no lo rechaza este trigger', async () => {
  idp.findAccountsByEmail.mockResolvedValue([NATIVE]);
  await expect(handler(event('PreSignUp_SignUp', EMAIL))).resolves.toBeDefined();
});
