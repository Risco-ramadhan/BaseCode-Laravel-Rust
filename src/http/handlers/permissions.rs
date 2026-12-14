use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::models::{Permission, PermissionPolicy, User};

#[laravel::query]
#[derive(Serialize)]
pub struct PermissionFilters {
    #[validate(max_length(100))]
    pub search: Option<String>,
    #[validate(max_length(100))]
    pub group: Option<String>,
}

#[laravel::input(fills = Permission)]
#[validate(authorize(PermissionPolicy::create))]
pub struct StorePermission {
    #[transform(lowercase)]
    #[validate(
        required,
        max_length(100),
        regex(r"\A[a-z0-9][a-z0-9\-_.]*\z"),
        unique(Permission::name)
    )]
    pub name: String,
    #[transform(lowercase)]
    #[serde(default = "default_group")]
    #[validate(required, max_length(100))]
    pub group_name: String,
    #[serde(default = "default_guard")]
    #[validate(required, max_length(50))]
    pub guard_name: String,
    #[validate(max_length(255))]
    pub description: Option<String>,
}

#[laravel::input(fills = Permission)]
#[validate(authorize(PermissionPolicy::update, route("permission")))]
pub struct UpdatePermission {
    #[transform(lowercase)]
    #[validate(required, max_length(100), regex(r"\A[a-z0-9][a-z0-9\-_.]*\z"), unique(Permission::name, ignore = route("permission")))]
    pub name: String,
    #[transform(lowercase)]
    #[serde(default = "default_group")]
    #[validate(required, max_length(100))]
    pub group_name: String,
    #[serde(default = "default_guard")]
    #[validate(required, max_length(50))]
    pub guard_name: String,
    #[validate(max_length(255))]
    pub description: Option<String>,
}

fn default_group() -> String {
    "general".to_owned()
}

fn default_guard() -> String {
    "web".to_owned()
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PermissionFilters>,
) -> laravel::Result<Page> {
    user.authorize(PermissionPolicy::view_any, ()).await?;

    let permissions = Permission::query()
        .with(Permission::roles)
        .with_count(Permission::users)
        .filter(
            filters
                .search
                .as_ref()
                .map(|term| Permission::name.contains(term) | Permission::description.contains(term)),
        )
        .filter(
            filters
                .group
                .as_ref()
                .filter(|g| !g.is_empty())
                .map(|group| Permission::group_name.eq(group)),
        )
        .order_by(Permission::group_name)
        .order_by(Permission::name)
        .paginate(15)
        .await?
        .appends(&filters);

    let all_groups: Vec<String> = Permission::query()
        .select_column(Permission::group_name)
        .distinct()
        .order_by(Permission::group_name)
        .pluck(Permission::group_name)
        .await?;

    let can = json!({
        "create": user.can(PermissionPolicy::create, ()).await?,
        "update": user.has_permission_to("permissions.update").await?,
        "delete": user.has_permission_to("permissions.delete").await?,
    });

    Ok(inertia::render(
        "Admin/Permissions/Index",
        props! { permissions, all_groups, filters, can },
    ))
}

pub async fn store(Valid(form): Valid<StorePermission>) -> laravel::Result<Redirect> {
    create!(Permission { ..form }).await?;
    inertia::flash("toast", "Permission created successfully.")?;

    Ok(redirect!(index))
}

pub async fn update(mut permission: Permission, Valid(form): Valid<UpdatePermission>) -> laravel::Result<Redirect> {
    update!(permission { ..form }).await?;
    inertia::flash("toast", "Permission updated successfully.")?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, permission: Permission) -> laravel::Result<Redirect> {
    user.authorize(PermissionPolicy::delete, &permission).await?;

    permission.delete().await?;
    inertia::flash("toast", "Permission deleted successfully.")?;

    Ok(redirect!(index))
}
