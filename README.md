# lambda-cognito-triggers-v1

Triggers del user pool de Cognito: Pre Sign-up, Post Confirmation, Post Authentication y Pre Token Generation. Post Confirmation y Post Authentication crean o reactivan el usuario en `ctv-tbl-users-write-<env>` y guardan `custom:id`.

```bash
npm ci
npm test
npm run build && npm run package   # trigger-*.zip para Terraform
```

El despliegue es con Terraform desde GitHub Actions (`develop` → dev, `main` → prod). Detalles en `CLAUDE.md`.
