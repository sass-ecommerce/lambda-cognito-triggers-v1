/** Tipos del dominio, sin lógica. El formato de almacenamiento vive en data/. */

/** Usuario. Fuente de verdad: ctv-tbl-users-write-<env> (dueño: lambda-users-v1). */
export interface User {
  /** Id del usuario: el mismo UUID que custom:id en Cognito y el claim `id` del token. */
  userId: string;
  /** sub de Cognito del usuario. */
  sub: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  /** ISO 8601. */
  createdAt: string;
  updatedAt: string;
  /** Borrado lógico: solo existe en los usuarios borrados. */
  deletedAt?: string;
}

/** Lo que Cognito sabe de la persona al confirmar el registro o al iniciar sesión. */
export interface CognitoProfile {
  sub: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}
