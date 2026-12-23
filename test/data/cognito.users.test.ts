import { CognitoIdentityProvider } from '../../src/data/cognito.users';

const send = jest.fn();
const idp = new CognitoIdentityProvider({ send } as never);

beforeEach(() => send.mockReset());

it('nativa o federada se decide por UserStatus, no por el username', async () => {
  send.mockResolvedValue({
    Users: [
      { Username: 'e4089478-40d1-706b-c4b0-56abc68a5fc5', UserStatus: 'CONFIRMED' },
      { Username: 'google_123', UserStatus: 'EXTERNAL_PROVIDER' },
      { UserStatus: 'CONFIRMED' },
    ],
  });

  await expect(idp.findAccountsByEmail('pool', 'a"b@example.com')).resolves.toEqual([
    { username: 'e4089478-40d1-706b-c4b0-56abc68a5fc5', federated: false },
    { username: 'google_123', federated: true },
  ]);
  expect(send.mock.calls[0][0].input).toEqual({
    UserPoolId: 'pool',
    Filter: 'email = "a\\"b@example.com"',
    Limit: 5,
  });
});

it('vincula la identidad federada a la cuenta nativa', async () => {
  send.mockResolvedValue({});
  await idp.linkProviderToUser('pool', 'native-sub', 'Google_123_456');
  expect(send.mock.calls[0][0].input).toEqual({
    UserPoolId: 'pool',
    DestinationUser: { ProviderName: 'Cognito', ProviderAttributeValue: 'native-sub' },
    SourceUser: {
      ProviderName: 'Google',
      ProviderAttributeName: 'Cognito_Subject',
      ProviderAttributeValue: '123_456',
    },
  });
});
