# Pre Sign-up: vincula Google a la cuenta nativa del mismo email o rechaza el registro nativo de un email que ya entró con Google.

locals {
  # Mismo nombre que tenía en lambda-users-products-v1: se adoptó con import.
  function_name = "${var.project}-lambda-trigger-pre-signup-${var.stage}-01"
}

module "lambda" {
  source = "sass-ecommerce/ctv-infraestructura-aws/modules/lambda"

  function_name      = local.function_name
  runtime            = "nodejs24.x"
  handler            = "index.handler"
  role_arn           = var.role_arn
  filename           = "${path.module}/../../trigger-pre-signup.zip"
  source_code_hash   = filebase64sha256("${path.module}/../../trigger-pre-signup.zip")
  log_retention_days = 7

  environment_variables = {
    STAGE = var.stage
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
