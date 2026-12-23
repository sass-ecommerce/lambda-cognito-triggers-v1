import type { PreSignUpTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../data/cognito.users';
import { isNativeUsername } from '../../shared/cognito-profile';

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
    const usernames = await identityProvider.findUsernamesByEmail(event.userPoolId, email);
    const nativeUsername = usernames.find((username) => isNativeUsername(username, email));

    if (nativeUsername) {
      await identityProvider.linkProviderToUser(event.userPoolId, nativeUsername, event.userName);
      console.log(`[pre-signup] linked ${event.userName} to the existing native account`);
    }

    event.response.autoConfirmUser = true;
    event.response.autoVerifyEmail = true;
    return event;
  }

  if (event.triggerSource === 'PreSignUp_SignUp') {
    const usernames = await identityProvider.findUsernamesByEmail(event.userPoolId, email);
    if (usernames.some((username) => !isNativeUsername(username, email))) {
      throw new Error(
        'An account with this email already exists via social sign-in. Please sign in with Google instead.',
      );
    }
  }

  return event;
};
