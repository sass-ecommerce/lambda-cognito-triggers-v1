import { isNativeUsername, resolveName, toCognitoProfile } from '../../src/shared/cognito-profile';

it('usa given_name y family_name cuando vienen', () => {
  expect(resolveName({ given_name: ' Ana ', family_name: 'Pérez', name: 'Otra Cosa' })).toEqual({
    firstName: 'Ana',
    lastName: 'Pérez',
  });
  expect(resolveName({ given_name: 'Ana' })).toEqual({ firstName: 'Ana', lastName: null });
});

it('si no, parte name en la primera palabra y el resto, como Nest', () => {
  expect(resolveName({ name: '  Ana María  de la Cruz ' })).toEqual({
    firstName: 'Ana',
    lastName: 'María de la Cruz',
  });
  expect(resolveName({ name: 'Ana' })).toEqual({ firstName: 'Ana', lastName: null });
  expect(resolveName({})).toEqual({ firstName: null, lastName: null });
});

it('sin sub o sin email no hay perfil', () => {
  expect(toCognitoProfile({ email: 'a@b.com' })).toBeNull();
  expect(toCognitoProfile({ sub: 's' })).toBeNull();
  expect(toCognitoProfile({ sub: 's', email: 'a@b.com', name: 'Ana' })).toEqual({
    sub: 's',
    email: 'a@b.com',
    firstName: 'Ana',
    lastName: null,
  });
});

it('username nativo = email, sin importar mayúsculas', () => {
  expect(isNativeUsername('Ana@Example.com', 'ana@example.com')).toBe(true);
  expect(isNativeUsername('Google_123', 'ana@example.com')).toBe(false);
  expect(isNativeUsername(undefined, 'ana@example.com')).toBe(false);
});
