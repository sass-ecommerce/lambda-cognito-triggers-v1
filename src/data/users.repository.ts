import {
  ConditionalCheckFailedException,
  DynamoDBClient,
  TransactionCanceledException,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import type { CognitoProfile, User } from '../models/user';
import { config } from '../shared/config';
import { EMAIL_SK, emailPk, PROFILE_SK, toEmailItem, toUserItem, userPk } from './users.table';

/** Puerto de salida: lo único que los triggers saben del almacenamiento de usuarios. */
export interface UsersRepository {
  /** userId reservado para el email (activo o borrado), con lectura consistente. */
  findUserIdByEmail(email: string): Promise<string | null>;
  /**
   * Usuario existente: actualiza sub y nombres y lo deja activo (quita
   * deletedAt). false si el perfil no existe.
   */
  reactivate(userId: string, profile: CognitoProfile, updatedAt: string): Promise<boolean>;
  /** Usuario nuevo: perfil + reserva del email. false si el email ya estaba reservado. */
  create(user: User): Promise<boolean>;
  /** Solo el perfil, para una reserva de email sin perfil. false si ya existía. */
  createProfile(user: User): Promise<boolean>;
}

const isConditionFailure = (error: unknown): boolean =>
  error instanceof ConditionalCheckFailedException;

export class DynamoUsersRepository implements UsersRepository {
  constructor(
    private readonly client: Pick<DynamoDBDocumentClient, 'send'>,
    private readonly table: () => string,
  ) {}

  async findUserIdByEmail(email: string): Promise<string | null> {
    const { Item } = await this.client.send(
      new GetCommand({
        TableName: this.table(),
        Key: { pk: emailPk(email), sk: EMAIL_SK },
        ConsistentRead: true,
      }),
    );
    return typeof Item?.userId === 'string' ? Item.userId : null;
  }

  async reactivate(userId: string, profile: CognitoProfile, updatedAt: string): Promise<boolean> {
    try {
      await this.client.send(
        new UpdateCommand({
          TableName: this.table(),
          Key: { pk: userPk(userId), sk: PROFILE_SK },
          UpdateExpression:
            'SET #sub = :sub, firstName = :firstName, lastName = :lastName, isActive = :true, updatedAt = :updatedAt REMOVE deletedAt',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeNames: { '#sub': 'sub' },
          ExpressionAttributeValues: {
            ':sub': profile.sub,
            ':firstName': profile.firstName,
            ':lastName': profile.lastName,
            ':true': true,
            ':updatedAt': updatedAt,
          },
        }),
      );
      return true;
    } catch (error) {
      if (isConditionFailure(error)) {
        return false;
      }
      throw error;
    }
  }

  async create(user: User): Promise<boolean> {
    try {
      await this.client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.table(),
                Item: toUserItem(user),
                ConditionExpression: 'attribute_not_exists(pk)',
              },
            },
            {
              Put: {
                TableName: this.table(),
                Item: toEmailItem(user),
                ConditionExpression: 'attribute_not_exists(pk)',
              },
            },
          ],
        }),
      );
      return true;
    } catch (error) {
      // Índice 1 = reserva del email: otro registro con el mismo email llegó antes.
      if (
        error instanceof TransactionCanceledException &&
        error.CancellationReasons?.[1]?.Code === 'ConditionalCheckFailed'
      ) {
        return false;
      }
      throw error;
    }
  }

  async createProfile(user: User): Promise<boolean> {
    try {
      await this.client.send(
        new PutCommand({
          TableName: this.table(),
          Item: toUserItem(user),
          ConditionExpression: 'attribute_not_exists(pk)',
        }),
      );
      return true;
    } catch (error) {
      if (isConditionFailure(error)) {
        return false;
      }
      throw error;
    }
  }
}

// Instancia a nivel de módulo: se reutiliza entre invocaciones (warm start).
const documentClient = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export const usersRepo: UsersRepository = new DynamoUsersRepository(
  documentClient,
  () => config.usersTable,
);
