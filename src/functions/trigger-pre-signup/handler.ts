import type { PreSignUpTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../data/cognito.users';

/**
 * Pre Sign-up.
 *
 * - Google (PreSignUp_ExternalProvider): si ya hay una cuenta nativa con el
 *   mismo email, vincula la identidad de Google a esa cuenta. Confirma y
 *   verifica el email (Google ya lo verificó).
 * - Registro nativo (PreSignUp_SignUp): lo rechaza si el email ya entró con Google.
 */
export const handler = async (event: PreSignUpTriggerEvent): Promise<PreSignUpTriggerEvent> => {
  const email = event.request.userAttributes.email;
  if (!email) {
    return event;
  }

  if (event.triggerSource === 'PreSignUp_ExternalProvider') {
    const accounts = await identityProvider.findAccountsByEmail(event.userPoolId, email);
    const native = accounts.find((account) => !account.federated);

    if (native) {
      await identityProvider.linkProviderToUser(event.userPoolId, native.username, event.userName);
      console.log(`[pre-signup] linked ${event.userName} to the existing native account`);
    }

    event.response.autoConfirmUser = true;
    event.response.autoVerifyEmail = true;
    return event;
  }

  if (event.triggerSource === 'PreSignUp_SignUp') {
    const accounts = await identityProvider.findAccountsByEmail(event.userPoolId, email);
    if (accounts.some((account) => account.federated)) {
      throw new Error(
        'An account with this email already exists via social sign-in. Please sign in with Google instead.',
      );
    }
  }

  return event;
};
