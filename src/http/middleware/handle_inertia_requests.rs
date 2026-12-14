use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::User;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let (roles, permissions) = match &user {
            Some(user) => (user.get_role_names().await?, user.get_all_permission_names().await?),
            None => (Vec::new(), Vec::new()),
        };

        Ok(props! {
            name => laravel::config().app.name.clone(),
            isLocal => laravel::config().app.debug,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            auth => json!({
                "user": user,
                "roles": roles,
                "permissions": permissions,
            }),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }

    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }
}
