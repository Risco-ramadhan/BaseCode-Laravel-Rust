use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;
use serde_json::json;

use crate::models::{Permission, Role, User, UserPolicy};

#[laravel::query]
#[derive(Serialize)]
pub struct UserFilters {
    #[validate(max_length(100))]
    pub search: Option<String>,
    #[validate(max_length(100))]
    pub role: Option<String>,
    #[validate(one_of("all", "active", "inactive"))]
    pub status: Option<String>,
}

#[laravel::input(fills = User)]
#[validate(authorize(UserPolicy::create))]
pub struct StoreUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email))]
    pub email: String,
    #[validate(required, password)]
    pub password: Password,
    #[serde(default = "default_active")]
    pub is_active: bool,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(50), each(exists(Role::id)))]
    pub role_ids: Vec<u64>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(200), each(exists(Permission::id)))]
    pub permission_ids: Vec<u64>,
}

#[laravel::input(fills = User)]
#[validate(authorize(UserPolicy::update, route("user")))]
pub struct UpdateUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email, ignore = route("user")))]
    pub email: String,
    #[fill(skip)]
    #[validate(password)]
    pub password: Option<Password>,
    #[serde(default = "default_active")]
    pub is_active: bool,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(50), each(exists(Role::id)))]
    pub role_ids: Vec<u64>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(200), each(exists(Permission::id)))]
    pub permission_ids: Vec<u64>,
}

fn default_active() -> bool {
    true
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<UserFilters>,
) -> laravel::Result<Page> {
    user.authorize(UserPolicy::view_any, ()).await?;

    let mut query = User::query()
        .with((User::roles.with(Role::permissions), User::permissions))
        .filter(
            filters
                .search
                .as_ref()
                .map(|term| User::name.contains(term) | User::email.contains(term)),
        )
        .filter(
            filters
                .role
                .as_ref()
                .filter(|r| !r.is_empty())
                .map(|role_name| User::roles.exists_where(Role::name.eq(role_name))),
        );

    if let Some(status) = filters.status.as_deref() {
        match status {
            "active" => query = query.filter(User::is_active.eq(true)),
            "inactive" => query = query.filter(User::is_active.eq(false)),
            _ => {}
        }
    }

    let users = query.order_by(User::id.desc()).paginate(10).await?.appends(&filters);

    let all_roles = Role::query().with(Role::permissions).order_by(Role::name).get().await?;

    let all_permissions = Permission::query()
        .order_by(Permission::group_name)
        .order_by(Permission::name)
        .get()
        .await?;

    let can = json!({
        "create": user.can(UserPolicy::create, ()).await?,
        "update": user.has_permission_to("users.update").await?,
        "delete": user.has_permission_to("users.delete").await?,
    });

    Ok(inertia::render(
        "Admin/Users/Index",
        props! { users, all_roles, all_permissions, filters, can },
    ))
}

pub async fn store(Valid(form): Valid<StoreUser>) -> laravel::Result<Redirect> {
    db::transaction(async |_| {
        let created = create!(User { ..&form }).await?;
        created.roles().sync(&form.role_ids).await?;
        created.permissions().sync(&form.permission_ids).await?;
        Ok::<_, laravel::Error>(())
    })
    .await?;

    inertia::flash("toast", "User created successfully.")?;

    Ok(redirect!(index))
}

pub async fn update(
    Authenticated(actor): Authenticated<User>,
    mut user: User,
    Valid(form): Valid<UpdateUser>,
) -> laravel::Result<Redirect> {
    if actor.id == user.id && !form.is_active {
        invalid!(is_active => "You cannot deactivate your own account.");
    }

    db::transaction(async |_| {
        if let Some(password) = &form.password {
            update!(user {
                password: password,
                ..&form
            })
            .await?;
        } else {
            update!(user { ..&form }).await?;
        }

        user.roles().sync(&form.role_ids).await?;
        user.permissions().sync(&form.permission_ids).await?;
        Ok::<_, laravel::Error>(())
    })
    .await?;

    inertia::flash("toast", "User updated successfully.")?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(actor): Authenticated<User>, user: User) -> laravel::Result<Redirect> {
    actor.authorize(UserPolicy::delete, &user).await?;

    user.delete().await?;
    inertia::flash("toast", "User deleted successfully.")?;

    Ok(redirect!(index))
}
