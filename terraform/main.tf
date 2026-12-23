# Una carpeta por trigger, cada una con el módulo compartido
# ctv-infraestructura-aws/modules/lambda y el rol compartido.

module "trigger_pre_signup" {
  source = "./trigger-pre-signup"

  project               = local.project
  stage                 = local.stage
  role_arn              = data.aws_ssm_parameter.lambda_role_arn.value
  cognito_user_pool_arn = local.user_pool_arn
  tags                  = local.tags
}

module "trigger_post_confirmation" {
  source = "./trigger-post-confirmation"

  project               = local.project
  stage                 = local.stage
  role_arn              = data.aws_ssm_parameter.lambda_role_arn.value
  cognito_user_pool_arn = local.user_pool_arn
  tags                  = local.tags
}

module "trigger_post_authentication" {
  source = "./trigger-post-authentication"

  project               = local.project
  stage                 = local.stage
  role_arn              = data.aws_ssm_parameter.lambda_role_arn.value
  cognito_user_pool_arn = local.user_pool_arn
  tags                  = local.tags
}

module "trigger_pre_token" {
  source = "./trigger-pre-token"

  project               = local.project
  stage                 = local.stage
  role_arn              = data.aws_ssm_parameter.lambda_role_arn.value
  cognito_user_pool_arn = local.user_pool_arn
  tags                  = local.tags
}
