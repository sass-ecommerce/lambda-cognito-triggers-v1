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
const event = (source: string, userName: string, email = EMAIL) =>
  triggerEvent<PreSignUpTriggerEvent>(source, userName, email ? { email } : {});

beforeEach(() => {
  jest.resetAllMocks();
  silenceConsole();
});

it('Google con cuenta nativa del mismo email: la vincula, confirma y verifica', async () => {
  idp.findUsernamesByEmail.mockResolvedValue(['Ana@Example.com']);
  const result = await handler(event('PreSignUp_ExternalProvider', GOOGLE));

  expect(idp.findUsernamesByEmail).toHaveBeenCalledWith(POOL_ID, EMAIL);
  expect(idp.linkProviderToUser).toHaveBeenCalledWith(POOL_ID, 'Ana@Example.com', GOOGLE);
  expect(result.response).toMatchObject({ autoConfirmUser: true, autoVerifyEmail: true });
});

it('Google sin cuenta nativa: no vincula, pero confirma y verifica', async () => {
  idp.findUsernamesByEmail.mockResolvedValue([]);
  const result = await handler(event('PreSignUp_ExternalProvider', GOOGLE));

  expect(idp.linkProviderToUser).not.toHaveBeenCalled();
  expect(result.response).toMatchObject({ autoConfirmUser: true, autoVerifyEmail: true });
});

it('registro nativo con un email que ya entró con Google: lo rechaza', async () => {
  idp.findUsernamesByEmail.mockResolvedValue([GOOGLE]);
  await expect(handler(event('PreSignUp_SignUp', EMAIL))).rejects.toThrow('sign in with Google');
});

it('registro nativo con email libre: pasa sin cambios', async () => {
  idp.findUsernamesByEmail.mockResolvedValue([]);
  const result = await handler(event('PreSignUp_SignUp', EMAIL));
  expect(result.response).toEqual({});
});

it('sin email u otros orígenes: no consulta Cognito', async () => {
  await handler(event('PreSignUp_ExternalProvider', GOOGLE, ''));
  await handler(event('PreSignUp_AdminCreateUser', EMAIL));
  expect(idp.findUsernamesByEmail).not.toHaveBeenCalled();
});
