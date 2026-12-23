const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
};

/** Se lee al usarse: pre-signup y pre-token no necesitan la tabla. */
export const config = {
  get usersTable(): string {
    return required('DYNAMODB_TABLE_USERS_WRITE');
  },
};
