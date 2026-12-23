import type { PreTokenGenerationV2TriggerEvent } from 'aws-lambda';

/** Pre Token Generation V2: agrega `id` (custom:id) y `tenantId` (custom:tenantId) al access token. */
export const handler = async (
  event: PreTokenGenerationV2TriggerEvent,
): Promise<PreTokenGenerationV2TriggerEvent> => {
  const { 'custom:id': id, 'custom:tenantId': tenantId } = event.request.userAttributes;

  return {
    ...event,
    response: {
      claimsAndScopeOverrideDetails: {
        accessTokenGeneration: {
          claimsToAddOrOverride: { id, tenantId },
        },
      },
    },
  };
};
