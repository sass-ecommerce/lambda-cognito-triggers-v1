import type { NativeAttributeValue } from '@aws-sdk/lib-dynamodb';
import type { User } from '../models/user';

/**
 * Formato de ctv-tbl-users-write-<env> (claves genéricas pk + sk).
 *
 *   pk = USER#<userId>   sk = PROFILE   el usuario (borrado lógico con deletedAt)
 *   pk = EMAIL#<email>   sk = EMAIL     reserva del email: único en el sistema,
 *                                       lleva al userId (vincular Google, reactivar)
 *
 * CONTRATO COMPARTIDO: es una copia de src/data/users.table.ts de
 * lambda-users-v1, dueño de la tabla. Los triggers Post Confirmation y Post
 * Authentication escriben con este mismo formato. Un cambio allá se replica
 * aquí; los tests de test/data/users.table.test.ts fijan el formato exacto.
 */

export const PROFILE_SK = 'PROFILE';
export const EMAIL_SK = 'EMAIL';

/** Los emails se reservan en minúsculas y sin espacios. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export const userPk = (userId: string): string => `USER#${userId}`;
export const emailPk = (email: string): string => `EMAIL#${normalizeEmail(email)}`;

export interface UserItem extends User {
  pk: string;
  sk: typeof PROFILE_SK;
  entity: 'USER';
}

export interface EmailItem {
  pk: string;
  sk: typeof EMAIL_SK;
  entity: 'EMAIL';
  email: string;
  userId: string;
  createdAt: string;
}

export const toUserItem = (user: User): UserItem => ({
  pk: userPk(user.userId),
  sk: PROFILE_SK,
  entity: 'USER',
  ...user,
});

export const toEmailItem = (user: User): EmailItem => ({
  pk: emailPk(user.email),
  sk: EMAIL_SK,
  entity: 'EMAIL',
  email: normalizeEmail(user.email),
  userId: user.userId,
  createdAt: user.createdAt,
});

/** Ítem de la tabla → User; null si no es un usuario. Copia explícita: no arrastra pk/sk/entity. */
export const fromItem = (item: Record<string, NativeAttributeValue> | undefined): User | null => {
  if (!item || item.entity !== 'USER') {
    return null;
  }
  const user: User = {
    userId: item.userId,
    sub: item.sub,
    email: item.email,
    firstName: item.firstName ?? null,
    lastName: item.lastName ?? null,
    isActive: item.isActive,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
  if (item.deletedAt !== undefined) {
    user.deletedAt = item.deletedAt;
  }
  return user;
};
