# CLAUDE.md

Guía para Claude Code (claude.ai/code) al trabajar en este repositorio.

## Qué es

Los 4 triggers del user pool de Cognito (`ctv-user-pool-<env>`), sacados de `lambda-users-products-v1`. Sigue `../LAMBDA-ARCHITECTURE.md`: una Lambda por trigger con hexagonal ligera.

| Función (`src/functions/`) | Trigger | Qué hace |
| --- | --- | --- |
| `trigger-pre-signup` | Pre Sign-up | Google: si existe una cuenta nativa con el mismo email, vincula la identidad de Google (`AdminLinkProviderForUser`); confirma y verifica el email. Registro nativo: lo rechaza si el email ya entró con Google. |
| `trigger-post-confirmation` | Post Confirmation | Registro nativo confirmado: crea o reactiva el usuario en `ctv-tbl-users-write-<env>` y guarda `custom:id`. **Bloqueante**: si falla, el error llega a la app. `ConfirmForgotPassword` no hace nada. |
| `trigger-post-authentication` | Post Authentication | Usuario sin `custom:id` (primer login con Google, o un registro que quedó a medias): igual que post-confirmation. **No bloquea**: si falla, solo registra el error. Con `custom:id` no hace nada. |
| `trigger-pre-token` | Pre Token Generation V2 | Claims `id` (`custom:id`) y `tenantId` (`custom:tenantId`) en el access token. |

Reemplazan a `POST /api/users/cognito-trigger` de Nest: los triggers escriben **directo** en la tabla de usuarios (decisión explícita), sin Postgres.

## Estructura

```
src/
├── functions/trigger-<nombre>/   1 carpeta = 1 Lambda (index.ts → export { handler }, handler.ts)
├── data/
│   ├── users.table.ts            COPIA del formato de lambda-users-v1 (dueño de la tabla)
│   ├── users.repository.ts       interface UsersRepository + DynamoDB (usersRepo)
│   └── cognito.users.ts          Cognito: buscar por email, vincular Google, custom:id
├── models/user.ts                tipos sin lógica
└── shared/
    ├── sync-user.ts              crear o reactivar el usuario (post-confirmation y post-authentication)
    ├── cognito-profile.ts        sub, email y nombres desde los atributos de Cognito
    └── config.ts
```

## Diseño

- **Contrato compartido con `lambda-users-v1`**: `src/data/users.table.ts` y `test/data/users.table.test.ts` son copias de los de ese repo. Un cambio de formato se hace allá primero y se replica aquí.
  - `USER#<userId>` / `PROFILE`: el usuario (`deletedAt` solo si borró su cuenta).
  - `EMAIL#<email en minúsculas>` / `EMAIL`: reserva del email → `userId`. No se borra al borrar la cuenta.
- **`syncUser`** (como `upsertFromCognitoConfirmation` de Nest):
  - Email reservado → mismo `userId`; actualiza `sub`, nombres, `isActive = true` y quita `deletedAt` (quien borró su cuenta y vuelve recupera su usuario).
  - Email nuevo → UUID nuevo; perfil + reserva en una transacción con `attribute_not_exists(pk)`. Si otro registro gana la carrera, reintenta una vez como usuario existente.
  - Después, `custom:id` en Cognito con el `userName` del evento.
- **Nombres**: `given_name`/`family_name`; si no vienen, `name` partido en la primera palabra y el resto.
- El user pool llega en cada evento (`event.userPoolId`): no hay variable de entorno para él.
- **Nativa o federada** (pre-signup): el pool usa el email como atributo de username, así que el `Username` de una cuenta nativa es su sub, no el email. Se decide por `UserStatus` (`EXTERNAL_PROVIDER` = Google).
- Los logs no imprimen el evento (trae el email): solo `userName` y el resultado.

## Comandos

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a `.build/<función>/`) y `npm run package` (`<función>.zip`). No hay `serverless offline`: los triggers se prueban con tests o en dev.

## Infraestructura

- **Adoptado con `import`** (`terraform/imports.tf`): las 4 Lambdas (función, log group y permiso `allow_cognito`) y el user pool los creó `lambda-users-products-v1`, que los soltó con `removed { destroy = false }`. Los nombres de las Lambdas no cambian (`ctv-lambda-trigger-<nombre>-<env>-01`): cambiarlos las recrearía.
- **User pool** (`terraform/cognito.tf`): solo se administra `lambda_config`; el resto está en `ignore_changes`. `prevent_destroy = true`. Su ARN para los permisos sale del data source, no del recurso (evita un ciclo).
- Rol IAM compartido `ctv-lambda-role-<env>` (SSM `/<env>/ctv/iam/lambda-role-arn`): tabla `users-write`, `ListUsers`, `AdminLinkProviderForUser`, `AdminUpdateUserAttributes`. Se define en `ctv-infraestructura-aws/infra/main.tf`.
- Post-confirmation y post-authentication reciben `DYNAMODB_TABLE_USERS_WRITE`.
- State: `ctv-terraform-state-<env>`, key `lambdas/cognito-triggers/<env>/terraform.tfstate`. `develop` → dev, `staging` → staging (no tiene user pool), `main` → prod. Un PR solo corre el plan; el push a la rama aplica.
- **Cualquier plan de este repo debe mostrar 0 destruidos.** Si un plan quiere reemplazar el user pool o una Lambda, no se aplica.
