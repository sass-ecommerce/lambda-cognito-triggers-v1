# Post Authentication: primer login con Google (o usuario sin custom:id) → usuario en ctv-tbl-users-write-<env> y custom:id.

locals {
  # Mismo nombre que tenía en lambda-users-products-v1: se adoptó con import.
  function_name              = "${var.project}-lambda-trigger-post-authentication-${var.stage}-01"
  dynamodb_table_users_write = "${var.project}-tbl-users-write-${var.stage}"
}

module "lambda" {
  source = "sass-ecommerce/ctv-infraestructura-aws/modules/lambda"

  function_name      = local.function_name
  runtime            = "nodejs24.x"
  handler            = "index.handler"
  role_arn           = var.role_arn
  filename           = "${path.module}/../../trigger-post-authentication.zip"
  source_code_hash   = filebase64sha256("${path.module}/../../trigger-post-authentication.zip")
  log_retention_days = 7

  environment_variables = {
    STAGE                      = var.stage
    DYNAMODB_TABLE_USERS_WRITE = local.dynamodb_table_users_write
  }

  # La clave es el statement id del permiso que ya existe (se importó).
  permissions = {
    allow_cognito = {
      action     = "lambda:InvokeFunction"
      principal  = "cognito-idp.amazonaws.com"
      source_arn = var.cognito_user_pool_arn
    }
  }

  tags = var.tags
}
