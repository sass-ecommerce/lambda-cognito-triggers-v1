import type { CognitoProfile } from '../models/user';

/**
 * Nombre y apellido desde los atributos de Cognito, como resolveName de Nest:
 * given_name/family_name (registro de la app y Google) y, si no vienen, el
 * atributo name partido en la primera palabra y el resto.
 */
export const resolveName = (
  attrs: Record<string, string | undefined>,
): Pick<CognitoProfile, 'firstName' | 'lastName'> => {
  const givenName = attrs.given_name?.trim();
  const familyName = attrs.family_name?.trim();
  if (givenName || familyName) {
    return { firstName: givenName || null, lastName: familyName || null };
  }

  const name = attrs.name?.trim();
  if (!name) {
    return { firstName: null, lastName: null };
  }
  const [firstName, ...rest] = name.split(/\s+/);
  return { firstName, lastName: rest.length ? rest.join(' ') : null };
};

/** null si falta el sub o el email: sin ellos no hay usuario que guardar. */
export const toCognitoProfile = (
  attrs: Record<string, string | undefined>,
): CognitoProfile | null => {
  const { sub, email } = attrs;
  if (!sub || !email) {
    return null;
  }
  return { sub, email, ...resolveName(attrs) };
};

/** Los usuarios nativos tienen como username su email; los de Google, "Google_<id>". */
export const isNativeUsername = (username: string | undefined, email: string): boolean =>
  username?.toLowerCase() === email.toLowerCase();
