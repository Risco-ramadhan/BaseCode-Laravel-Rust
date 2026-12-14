use laravel::auth::policy;
use laravel::model::{BelongsToMany, Faker, IntoCreate, MorphKey, MorphedByMany, create, factory, join_row, model};
use laravel::time::Timestamp;

use crate::models::{RbacSubject, Role, User};

#[join_row(table = "model_has_permissions")]
pub struct ModelHasPermission {
    pub model: MorphKey<RbacSubject>,
}

#[model]
pub struct Permission {
    pub id: u64,
    pub name: String,
    #[default]
    pub guard_name: String,
    #[default]
    pub group_name: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many(
        table = "role_has_permissions",
        foreign_join_key = "permission_id",
        related_join_key = "role_id"
    )]
    pub roles: BelongsToMany<Role>,

    #[morphed_by_many(ModelHasPermission::model)]
    pub users: MorphedByMany<User>,
}

pub struct PermissionPolicy;

#[policy]
impl PermissionPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("permissions.view").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("permissions.create").await
    }

    pub async fn update(user: &User, _permission: &Permission) -> laravel::Result<bool> {
        user.has_permission_to("permissions.update").await
    }

    pub async fn delete(user: &User, _permission: &Permission) -> laravel::Result<bool> {
        user.has_permission_to("permissions.delete").await
    }
}

#[factory(Permission)]
pub struct PermissionFactory;

impl PermissionFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Permission> {
        let name = format!("module.{}", fake.unique().word().to_lowercase());
        create!(Permission {
            name,
            guard_name: "web",
            group_name: "general",
            description: Some(fake.sentence()),
        })
    }
}
