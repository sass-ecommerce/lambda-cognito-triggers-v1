import type { PostAuthenticationTriggerEvent } from 'aws-lambda';
import { identityProvider } from '../../data/cognito.users';
import { toCognitoProfile } from '../../shared/cognito-profile';
import { syncUser } from '../../shared/sync-user';

/**
 * Post Authentication: el primer login con Google (que no pasa por Post
 * Confirmation) crea o reactiva el usuario y guarda custom:id. También
 * completa a cualquier usuario que haya quedado sin custom:id.
 *
 * Corre en cada login: si ya tiene custom:id no hace nada, y si falla solo
 * registra el error, para no dejar a nadie sin poder entrar.
 */
export const handler = async (
  event: PostAuthenticationTriggerEvent,
): Promise<PostAuthenticationTriggerEvent> => {
  const attrs = event.request.userAttributes;
  if (attrs['custom:id']) {
    return event;
  }

  try {
    const profile = toCognitoProfile(attrs);
    if (!profile) {
      console.warn(`[post-authentication] ${event.userName} has no sub or email`);
      return event;
    }
    const { userId, outcome } = await syncUser(profile);
    await identityProvider.setUserId(event.userPoolId, event.userName, userId);
    console.log(`[post-authentication] ${event.userName} ${outcome} as ${userId}`);
  } catch (error) {
    console.error(`[post-authentication] could not sync ${event.userName}`, error);
  }

  return event;
};
