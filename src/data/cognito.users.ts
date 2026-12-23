import {
  AdminLinkProviderForUserCommand,
  AdminUpdateUserAttributesCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand,
} from '@aws-sdk/client-cognito-identity-provider';

/** Puerto de salida hacia Cognito. El user pool llega en cada evento del trigger. */
export interface IdentityProvider {
  /** Usernames de las cuentas con ese email (nativa y/o federadas). */
  findUsernamesByEmail(userPoolId: string, email: string): Promise<string[]>;
  /** Vincula una identidad federada ("Google_<id>") a la cuenta nativa. */
  linkProviderToUser(
    userPoolId: string,
    nativeUsername: string,
    federatedUsername: string,
  ): Promise<void>;
  /** Guarda custom:id, que pre-token pone en el claim `id`. */
  setUserId(userPoolId: string, username: string, userId: string): Promise<void>;
}

/** El filtro de ListUsers va entre comillas: se escapan las del email. */
const quote = (value: string): string => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

export class CognitoIdentityProvider implements IdentityProvider {
  constructor(private readonly client: Pick<CognitoIdentityProviderClient, 'send'>) {}

  async findUsernamesByEmail(userPoolId: string, email: string): Promise<string[]> {
    const { Users } = await this.client.send(
      new ListUsersCommand({
        UserPoolId: userPoolId,
        Filter: `email = "${quote(email)}"`,
        Limit: 5,
      }),
    );
    return (Users ?? []).flatMap((user) => (user.Username ? [user.Username] : []));
  }

  async linkProviderToUser(
    userPoolId: string,
    nativeUsername: string,
    federatedUsername: string,
  ): Promise<void> {
    const separator = federatedUsername.indexOf('_');
    await this.client.send(
      new AdminLinkProviderForUserCommand({
        UserPoolId: userPoolId,
        DestinationUser: { ProviderName: 'Cognito', ProviderAttributeValue: nativeUsername },
        SourceUser: {
          ProviderName: federatedUsername.slice(0, separator),
          ProviderAttributeName: 'Cognito_Subject',
          ProviderAttributeValue: federatedUsername.slice(separator + 1),
        },
      }),
    );
  }

  async setUserId(userPoolId: string, username: string, userId: string): Promise<void> {
    await this.client.send(
      new AdminUpdateUserAttributesCommand({
        UserPoolId: userPoolId,
        Username: username,
        UserAttributes: [{ Name: 'custom:id', Value: userId }],
      }),
    );
  }
}

export const identityProvider: IdentityProvider = new CognitoIdentityProvider(
  new CognitoIdentityProviderClient({}),
);
