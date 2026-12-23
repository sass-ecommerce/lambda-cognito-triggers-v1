import {
  ConditionalCheckFailedException,
  TransactionCanceledException,
} from '@aws-sdk/client-dynamodb';
import { DynamoUsersRepository } from '../../src/data/users.repository';
import { profile, user, USER_ID } from '../support/mocks';

const TABLE = 'ctv-tbl-users-write-test';
const send = jest.fn();
const repo = new DynamoUsersRepository({ send } as never, () => TABLE);
const input = (call = 0) => send.mock.calls[call][0].input;

const conditionFailed = () =>
  new ConditionalCheckFailedException({ message: 'failed', $metadata: {} });
const cancelled = (codes: string[]) =>
  new TransactionCanceledException({
    message: 'cancelled',
    $metadata: {},
    CancellationReasons: codes.map((Code) => ({ Code })),
  });

beforeEach(() => send.mockReset());

it('findUserIdByEmail lee la reserva normalizada con lectura consistente', async () => {
  send.mockResolvedValue({ Item: { userId: USER_ID } });
  await expect(repo.findUserIdByEmail(' Ana@Example.com ')).resolves.toBe(USER_ID);
  expect(input()).toEqual({
    TableName: TABLE,
    Key: { pk: 'EMAIL#ana@example.com', sk: 'EMAIL' },
    ConsistentRead: true,
  });

  send.mockResolvedValue({});
  await expect(repo.findUserIdByEmail('x@y.com')).resolves.toBeNull();
});

it('reactivate pone sub, nombres, activo y quita deletedAt si el perfil existe', async () => {
  send.mockResolvedValue({});
  await expect(repo.reactivate(USER_ID, profile({ sub: 'sub-2' }), 'NOW')).resolves.toBe(true);
  expect(input()).toMatchObject({
    Key: { pk: `USER#${USER_ID}`, sk: 'PROFILE' },
    UpdateExpression: expect.stringContaining('REMOVE deletedAt'),
    ConditionExpression: 'attribute_exists(pk)',
    ExpressionAttributeValues: {
      ':sub': 'sub-2',
      ':firstName': 'Ana',
      ':lastName': 'Pérez',
      ':true': true,
      ':updatedAt': 'NOW',
    },
  });

  send.mockRejectedValue(conditionFailed());
  await expect(repo.reactivate(USER_ID, profile(), 'NOW')).resolves.toBe(false);
});

it('create escribe perfil y reserva del email en una transacción condicionada', async () => {
  send.mockResolvedValue({});
  await expect(repo.create(user())).resolves.toBe(true);
  const items = input().TransactItems;
  expect(items).toHaveLength(2);
  expect(items[0].Put).toMatchObject({
    TableName: TABLE,
    Item: { pk: `USER#${USER_ID}`, sk: 'PROFILE', entity: 'USER' },
    ConditionExpression: 'attribute_not_exists(pk)',
  });
  expect(items[1].Put).toMatchObject({
    Item: { pk: 'EMAIL#ana@example.com', sk: 'EMAIL', entity: 'EMAIL', userId: USER_ID },
    ConditionExpression: 'attribute_not_exists(pk)',
  });
});

it('create devuelve false si el email ya estaba reservado y relanza otros fallos', async () => {
  send.mockRejectedValue(cancelled(['None', 'ConditionalCheckFailed']));
  await expect(repo.create(user())).resolves.toBe(false);

  send.mockRejectedValue(cancelled(['ConditionalCheckFailed', 'None']));
  await expect(repo.create(user())).rejects.toBeInstanceOf(TransactionCanceledException);
});

it('createProfile no pisa un perfil existente', async () => {
  send.mockResolvedValue({});
  await expect(repo.createProfile(user())).resolves.toBe(true);
  expect(input().ConditionExpression).toBe('attribute_not_exists(pk)');

  send.mockRejectedValue(conditionFailed());
  await expect(repo.createProfile(user())).resolves.toBe(false);
});
