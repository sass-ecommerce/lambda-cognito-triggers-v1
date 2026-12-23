import { randomUUID } from 'node:crypto';
import { usersRepo } from '../data/users.repository';
import type { CognitoProfile, User } from '../models/user';

export interface SyncResult {
  userId: string;
  outcome: 'created' | 'reactivated';
}

const newUser = (userId: string, profile: CognitoProfile, now: string): User => ({
  userId,
  sub: profile.sub,
  email: profile.email,
  firstName: profile.firstName,
  lastName: profile.lastName,
  isActive: true,
  createdAt: now,
  updatedAt: now,
});

/**
 * Lo que hacía upsertFromCognitoConfirmation de Nest, contra ctv-tbl-users-write:
 *
 * - Email ya reservado (usuario activo o que borró su cuenta y vuelve):
 *   se reutiliza su userId, se actualizan sub y nombres y queda activo.
 * - Email nuevo: usuario con un UUID nuevo + reserva del email, en una transacción.
 *
 * Si otro registro con el mismo email gana la carrera, se reintenta una vez
 * por el camino del usuario existente.
 */
export const syncUser = async (
  profile: CognitoProfile,
  now: string = new Date().toISOString(),
): Promise<SyncResult> => {
  for (let attempt = 0; attempt < 2; attempt++) {
    const existingId = await usersRepo.findUserIdByEmail(profile.email);

    if (existingId) {
      if (await usersRepo.reactivate(existingId, profile, now)) {
        return { userId: existingId, outcome: 'reactivated' };
      }
      // Reserva del email sin perfil: se completa con el mismo userId.
      if (await usersRepo.createProfile(newUser(existingId, profile, now))) {
        return { userId: existingId, outcome: 'created' };
      }
      continue;
    }

    const user = newUser(randomUUID(), profile, now);
    if (await usersRepo.create(user)) {
      return { userId: user.userId, outcome: 'created' };
    }
  }

  throw new Error(`Could not sync the user with sub ${profile.sub}`);
};
