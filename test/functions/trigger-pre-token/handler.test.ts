import type { PreTokenGenerationV2TriggerEvent } from 'aws-lambda';
import { handler } from '../../../src/functions/trigger-pre-token/handler';
import { triggerEvent } from '../../support/mocks';

const event = (userAttributes: Record<string, string>) =>
  triggerEvent<PreTokenGenerationV2TriggerEvent>(
    'TokenGeneration_Authentication',
    'u',
    userAttributes,
  );

it('agrega id y tenantId al access token', async () => {
  const result = await handler(event({ 'custom:id': 'user-1', 'custom:tenantId': 'tenant-1' }));
  expect(result.response.claimsAndScopeOverrideDetails?.accessTokenGeneration).toEqual({
    claimsToAddOrOverride: { id: 'user-1', tenantId: 'tenant-1' },
  });
});

it('sin tienda todavía: tenantId no viaja en el token', async () => {
  const result = await handler(event({ 'custom:id': 'user-1' }));
  const claims =
    result.response.claimsAndScopeOverrideDetails?.accessTokenGeneration?.claimsToAddOrOverride;
  expect(JSON.parse(JSON.stringify(claims))).toEqual({ id: 'user-1' });
});
