use laravel::auth::{Access, policy};
use laravel::model::{BelongsToMany, Faker, IntoCreate, MorphKey, MorphedByMany, create, factory, join_row, model};
use laravel::time::Timestamp;

use crate::models::{Permission, RbacSubject, User};

#[join_row(table = "model_has_roles")]
pub struct ModelHasRole {
    pub model: MorphKey<RbacSubject>,
}

#[model]
pub struct Role {
    pub id: u64,
    pub name: String,
    #[default]
    pub guard_name: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many(
        table = "role_has_permissions",
        foreign_join_key = "role_id",
        related_join_key = "permission_id"
    )]
    pub permissions: BelongsToMany<Permission>,

    #[morphed_by_many(ModelHasRole::model)]
    pub users: MorphedByMany<User>,
}

impl Role {
    pub fn is_protected(&self) -> bool {
        self.name == "super-admin"
    }
}

pub struct RolePolicy;

#[policy]
impl RolePolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("roles.view").await
    }

    pub async fn view(user: &User, _role: &Role) -> laravel::Result<bool> {
        user.has_permission_to("roles.view").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("roles.create").await
    }

    pub async fn update(user: &User, _role: &Role) -> laravel::Result<bool> {
        user.has_permission_to("roles.update").await
    }

    pub async fn delete(user: &User, role: &Role) -> laravel::Result<Access> {
        if role.is_protected() {
            return Ok(Access::deny("The super-admin role cannot be deleted."));
        }

        if user.has_permission_to("roles.delete").await? {
            Ok(Access::allow())
        } else {
            Ok(Access::deny("You do not have permission to delete roles."))
        }
    }
}

#[factory(Role)]
pub struct RoleFactory;

impl RoleFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Role> {
        let slug = fake.unique().word().to_lowercase();
        create!(Role {
            name: slug,
            guard_name: "web",
            description: Some(fake.sentence()),
        })
    }
}
