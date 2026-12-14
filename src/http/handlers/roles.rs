use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;
use serde_json::json;

use crate::models::{Permission, Role, RolePolicy, User};

#[laravel::query]
#[derive(Serialize)]
pub struct RoleFilters {
    #[validate(max_length(100))]
    pub search: Option<String>,
}

#[laravel::input(fills = Role)]
#[validate(authorize(RolePolicy::create))]
pub struct StoreRole {
    #[transform(lowercase)]
    #[validate(required, max_length(100), regex(r"\A[a-z0-9][a-z0-9\-_.]*\z"), unique(Role::name))]
    pub name: String,
    #[serde(default = "default_guard")]
    #[validate(required, max_length(50))]
    pub guard_name: String,
    #[validate(max_length(255))]
    pub description: Option<String>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(300), each(exists(Permission::id)))]
    pub permission_ids: Vec<u64>,
}

#[laravel::input(fills = Role)]
#[validate(authorize(RolePolicy::update, route("role")))]
pub struct UpdateRole {
    #[transform(lowercase)]
    #[validate(required, max_length(100), regex(r"\A[a-z0-9][a-z0-9\-_.]*\z"), unique(Role::name, ignore = route("role")))]
    pub name: String,
    #[serde(default = "default_guard")]
    #[validate(required, max_length(50))]
    pub guard_name: String,
    #[validate(max_length(255))]
    pub description: Option<String>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(300), each(exists(Permission::id)))]
    pub permission_ids: Vec<u64>,
}

fn default_guard() -> String {
    "web".to_owned()
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<RoleFilters>,
) -> laravel::Result<Page> {
    user.authorize(RolePolicy::view_any, ()).await?;

    let roles = Role::query()
        .with(Role::permissions)
        .with_count(Role::users)
        .filter(
            filters
                .search
                .as_ref()
                .map(|term| Role::name.contains(term) | Role::description.contains(term)),
        )
        .order_by(Role::name)
        .get()
        .await?;

    let all_permissions = Permission::query()
        .order_by(Permission::group_name)
        .order_by(Permission::name)
        .get()
        .await?;

    let can = json!({
        "create": user.can(RolePolicy::create, ()).await?,
        "update": user.has_permission_to("roles.update").await?,
        "delete": user.has_permission_to("roles.delete").await?,
    });

    Ok(inertia::render(
        "Admin/Roles/Index",
        props! { roles, all_permissions, filters, can },
    ))
}

pub async fn store(Valid(form): Valid<StoreRole>) -> laravel::Result<Redirect> {
    db::transaction(async |_| {
        let role = create!(Role { ..&form }).await?;
        role.permissions().sync(&form.permission_ids).await?;
        Ok::<_, laravel::Error>(())
    })
    .await?;

    inertia::flash("toast", "Role created successfully.")?;

    Ok(redirect!(index))
}

pub async fn update(mut role: Role, Valid(form): Valid<UpdateRole>) -> laravel::Result<Redirect> {
    if role.is_protected() && form.name != "super-admin" {
        invalid!(name => "The super-admin role name cannot be changed.");
    }

    db::transaction(async |_| {
        update!(role { ..&form }).await?;
        role.permissions().sync(&form.permission_ids).await?;
        Ok::<_, laravel::Error>(())
    })
    .await?;

    inertia::flash("toast", "Role updated successfully.")?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, role: Role) -> laravel::Result<Redirect> {
    user.authorize(RolePolicy::delete, &role).await?;

    role.delete().await?;
    inertia::flash("toast", "Role deleted successfully.")?;

    Ok(redirect!(index))
}
