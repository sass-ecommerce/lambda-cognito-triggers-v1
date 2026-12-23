# Adopción de lo que creó lambda-users-products-v1, que lo soltó de su state
# con removed { destroy = false }. Una vez importado, estos bloques no hacen
# nada; se quedan para los ambientes que aún no lo aplicaron (prod).
# staging no tiene user pool.

import {
  to = aws_cognito_user_pool.this
  id = local.user_pool_id
}

import {
  to = module.trigger_pre_signup.module.lambda.aws_lambda_function.this
  id = "${local.project}-lambda-trigger-pre-signup-${local.stage}-01"
}

import {
  to = module.trigger_pre_signup.module.lambda.aws_cloudwatch_log_group.this
  id = "/aws/lambda/${local.project}-lambda-trigger-pre-signup-${local.stage}-01"
}

import {
  to = module.trigger_pre_signup.module.lambda.aws_lambda_permission.this["allow_cognito"]
  id = "${local.project}-lambda-trigger-pre-signup-${local.stage}-01/allow_cognito"
}

import {
  to = module.trigger_post_confirmation.module.lambda.aws_lambda_function.this
  id = "${local.project}-lambda-trigger-post-confirmation-${local.stage}-01"
}

import {
  to = module.trigger_post_confirmation.module.lambda.aws_cloudwatch_log_group.this
  id = "/aws/lambda/${local.project}-lambda-trigger-post-confirmation-${local.stage}-01"
}

import {
  to = module.trigger_post_confirmation.module.lambda.aws_lambda_permission.this["allow_cognito"]
  id = "${local.project}-lambda-trigger-post-confirmation-${local.stage}-01/allow_cognito"
}

import {
  to = module.trigger_post_authentication.module.lambda.aws_lambda_function.this
  id = "${local.project}-lambda-trigger-post-authentication-${local.stage}-01"
}

import {
  to = module.trigger_post_authentication.module.lambda.aws_cloudwatch_log_group.this
  id = "/aws/lambda/${local.project}-lambda-trigger-post-authentication-${local.stage}-01"
}

import {
  to = module.trigger_post_authentication.module.lambda.aws_lambda_permission.this["allow_cognito"]
  id = "${local.project}-lambda-trigger-post-authentication-${local.stage}-01/allow_cognito"
}

import {
  to = module.trigger_pre_token.module.lambda.aws_lambda_function.this
  id = "${local.project}-lambda-trigger-pre-token-${local.stage}-01"
}

import {
  to = module.trigger_pre_token.module.lambda.aws_cloudwatch_log_group.this
  id = "/aws/lambda/${local.project}-lambda-trigger-pre-token-${local.stage}-01"
}

import {
  to = module.trigger_pre_token.module.lambda.aws_lambda_permission.this["allow_cognito"]
  id = "${local.project}-lambda-trigger-pre-token-${local.stage}-01/allow_cognito"
}
