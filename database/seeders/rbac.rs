use laravel::db::seeder;
use laravel::model::row;

use crate::models::{Permission, Role};

const PERMISSIONS: &[(&str, &str, &str)] = &[
    ("dashboard.view", "dashboard", "View admin dashboard overview"),
    ("users.view", "users", "View users list and assigned roles"),
    ("users.create", "users", "Create new user accounts"),
    ("users.update", "users", "Update users, roles, and direct permissions"),
    ("users.delete", "users", "Delete user accounts"),
    ("roles.view", "roles", "View roles and permission matrix"),
    ("roles.create", "roles", "Create new roles"),
    ("roles.update", "roles", "Edit roles and sync role permissions"),
    ("roles.delete", "roles", "Delete non-protected roles"),
    ("permissions.view", "permissions", "View permissions catalog"),
    (
        "permissions.create",
        "permissions",
        "Create permissions and CRUD batches",
    ),
    ("permissions.update", "permissions", "Edit permission metadata"),
    ("permissions.delete", "permissions", "Delete permissions"),
];

#[seeder]
pub async fn rbac() -> laravel::Result<()> {
    let permission_rows = PERMISSIONS.iter().map(|&(name, group_name, description)| {
        row!(Permission {
            name,
            guard_name: "web",
            group_name,
            description: Some(description),
        })
    });

    Permission::upsert(
        permission_rows,
        (Permission::name, Permission::guard_name),
        (Permission::group_name, Permission::description),
    )
    .await?;

    let role_rows = [
        ("super-admin", "Full unrestricted access across all resources"),
        ("admin", "Manage users, roles, and view permissions"),
        ("manager", "View dashboard, manage users, and inspect roles"),
        ("viewer", "Read-only dashboard access"),
    ]
    .into_iter()
    .map(|(name, description)| {
        row!(Role {
            name,
            guard_name: "web",
            description: Some(description),
        })
    });

    Role::upsert(role_rows, (Role::name, Role::guard_name), [Role::description]).await?;

    let all_permissions = Permission::all().await?;

    let sync_role_permissions = |role_name: &'static str, allowed: &'static [&'static str]| {
        let perms = &all_permissions;
        async move {
            if let Some(role) = Role::first_where(Role::name.eq(role_name)).await? {
                let ids: Vec<u64> = perms
                    .iter()
                    .filter(|p| allowed.is_empty() || allowed.contains(&p.name.as_str()))
                    .map(|p| p.id)
                    .collect();
                role.permissions().sync(&ids).await?;
            }
            Ok::<_, laravel::Error>(())
        }
    };

    sync_role_permissions("super-admin", &[]).await?;
    sync_role_permissions(
        "admin",
        &[
            "dashboard.view",
            "users.view",
            "users.create",
            "users.update",
            "users.delete",
            "roles.view",
            "roles.create",
            "roles.update",
            "roles.delete",
            "permissions.view",
        ],
    )
    .await?;
    sync_role_permissions(
        "manager",
        &[
            "dashboard.view",
            "users.view",
            "users.update",
            "roles.view",
            "permissions.view",
        ],
    )
    .await?;
    sync_role_permissions("viewer", &["dashboard.view"]).await?;

    Ok(())
}
