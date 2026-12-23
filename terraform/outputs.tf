output "user_pool_id" {
  description = "Id del user pool de Cognito"
  value       = local.user_pool_id
}

output "trigger_lambda_names" {
  description = "Nombres de las Lambdas de los triggers"
  value = {
    pre_signup          = module.trigger_pre_signup.lambda_name
    post_confirmation   = module.trigger_post_confirmation.lambda_name
    post_authentication = module.trigger_post_authentication.lambda_name
    pre_token           = module.trigger_pre_token.lambda_name
  }
}
