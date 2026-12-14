use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{DashboardPolicy, Permission, Role, User};

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(DashboardPolicy::view, ()).await?;

    let users_count = User::query().count().await?;
    let active_users_count = User::query().filter(User::is_active.eq(true)).count().await?;
    let roles_count = Role::query().count().await?;
    let permissions_count = Permission::query().count().await?;

    let roles = Role::query()
        .with_count((Role::users, Role::permissions))
        .order_by(Role::name)
        .get()
        .await?;

    let recent_users = User::query()
        .with(User::roles)
        .latest(User::created_at)
        .limit(5)
        .get()
        .await?;

    let stats = json!({
        "users": users_count,
        "activeUsers": active_users_count,
        "roles": roles_count,
        "permissions": permissions_count,
    });

    Ok(inertia::render(
        "Admin/Dashboard",
        props! { stats, roles, recent_users },
    ))
}
