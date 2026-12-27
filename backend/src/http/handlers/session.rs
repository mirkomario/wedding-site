use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::http::NoContent;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[transform(lowercase)]
    #[validate(required, email)]
    email: String,
    #[validate(required)]
    password: Password,
}

pub async fn show(Authenticated(user): Authenticated<User>) -> Json<User> {
    Json(user)
}

pub async fn store(auth: Auth<User>, form: Valid<Login>) -> laravel::Result<Json<User>> {
    let user = auth.attempt(&form.email, &form.password).remember(true).await?;

    Ok(Json(user))
}

pub async fn destroy(auth: Auth<User>) -> laravel::Result<NoContent> {
    auth.logout_current_device().await?;

    Ok(NoContent)
}
