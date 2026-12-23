# Parámetros publicados por ctv-infraestructura-aws.

data "aws_ssm_parameter" "lambda_role_arn" {
  name = "/${local.stage}/${local.project}/iam/lambda-role-arn"
}

# El ARN del pool sale del data source y no de aws_cognito_user_pool.this:
# el pool apunta a las Lambdas y las Lambdas al pool, sería un ciclo.
data "aws_cognito_user_pools" "this" {
  name = "${local.project}-user-pool-${local.stage}"
}

locals {
  user_pool_id  = tolist(data.aws_cognito_user_pools.this.ids)[0]
  user_pool_arn = tolist(data.aws_cognito_user_pools.this.arns)[0]
}
