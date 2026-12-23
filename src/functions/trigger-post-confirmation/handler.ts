import type { PostConfirmationTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../data/cognito.users';
import { toCognitoProfile } from '../../shared/cognito-profile';
import { syncUser } from '../../shared/sync-user';

/**
 * Post Confirmation: registro nativo confirmado → usuario en
 * ctv-tbl-users-write y custom:id en Cognito.
 *
 * Bloqueante: si falla, Cognito devuelve el error a la app y el registro no
 * queda a medias sin avisar (post-authentication lo completa en el login).
 * ConfirmForgotPassword no toca el usuario: ya existe.
 */
export const handler = async (
  event: PostConfirmationTriggerEvent,
): Promise<PostConfirmationTriggerEvent> => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') {
    return event;
  }

  const profile = toCognitoProfile(event.request.userAttributes);
  if (!profile) {
    throw new Error(`[post-confirmation] ${event.userName} has no sub or email`);
  }

  const { userId, outcome } = await syncUser(profile);
  await identityProvider.setUserId(event.userPoolId, event.userName, userId);
  console.log(`[post-confirmation] ${event.userName} ${outcome} as ${userId}`);

  return event;
};
