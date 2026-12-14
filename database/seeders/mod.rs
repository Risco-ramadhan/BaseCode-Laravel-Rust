mod rbac;

pub use rbac::rbac;

use laravel::db::seeder;
use laravel::model::create;

use crate::models::{Role, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    rbac().await?;

    let seed_accounts = [
        ("Super Admin", "admin@example.com", "super-admin"),
        ("Operations Manager", "manager@example.com", "manager"),
        ("Read-Only Viewer", "viewer@example.com", "viewer"),
    ];

    for (name, email, role_name) in seed_accounts {
        let user = User::first_or_create(
            User::email.eq(email),
            create!(User {
                name,
                password: "password",
                email_verified_at: laravel::now(),
                is_active: true,
                ..
            }),
        )
        .await?;

        if let Some(role) = Role::first_where(Role::name.eq(role_name)).await? {
            user.roles().sync([role.id]).await?;
        }
    }

    Ok(())
}
