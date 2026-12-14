use std::collections::BTreeSet;

use laravel::auth::{Access, Authenticatable, RememberToken, policy};
use laravel::hash::PasswordHash;
use laravel::model::{Faker, IntoCreate, MorphToMany, create, factory, model, morph};
use laravel::time::Timestamp;

use crate::models::{ModelHasPermission, ModelHasRole, Permission, Role};

#[morph]
pub enum RbacSubject {
    User(User),
}

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[morph_to_many(ModelHasRole::model)]
    pub roles: MorphToMany<Role>,

    #[morph_to_many(ModelHasPermission::model)]
    pub permissions: MorphToMany<Permission>,
}

impl User {
    pub async fn is_super_admin(&self) -> laravel::Result<bool> {
        self.has_role("super-admin").await
    }

    pub async fn has_role(&self, role_name: &str) -> laravel::Result<bool> {
        self.roles().query().filter(Role::name.eq(role_name)).exists().await
    }

    pub async fn has_any_role(&self, role_names: &[&str]) -> laravel::Result<bool> {
        if role_names.is_empty() {
            return Ok(false);
        }

        self.roles()
            .query()
            .filter(Role::name.is_in(role_names.iter().copied()))
            .exists()
            .await
    }

    pub async fn has_direct_permission(&self, permission_name: &str) -> laravel::Result<bool> {
        self.permissions()
            .query()
            .filter(Permission::name.eq(permission_name))
            .exists()
            .await
    }

    pub async fn has_permission_to(&self, permission_name: &str) -> laravel::Result<bool> {
        if !self.is_active {
            return Ok(false);
        }

        if self.is_super_admin().await? {
            return Ok(true);
        }

        if self.has_direct_permission(permission_name).await? {
            return Ok(true);
        }

        let role_ids: Vec<u64> = self.roles().query().pluck(Role::id).await?;
        if role_ids.is_empty() {
            return Ok(false);
        }

        Permission::query()
            .filter(Permission::name.eq(permission_name))
            .has_where(Permission::roles, Role::id.is_in(&role_ids))
            .exists()
            .await
    }

    pub async fn get_role_names(&self) -> laravel::Result<Vec<String>> {
        self.roles().query().order_by(Role::name).pluck(Role::name).await
    }

    pub async fn get_all_permission_names(&self) -> laravel::Result<Vec<String>> {
        if self.is_super_admin().await? {
            return Permission::query()
                .order_by(Permission::name)
                .pluck(Permission::name)
                .await;
        }

        let mut names = BTreeSet::new();

        let direct = self.permissions().query().pluck(Permission::name).await?;
        names.extend(direct);

        let roles = self.roles().query().with(Role::permissions).get().await?;
        for role in roles {
            for perm in role.permissions.iter() {
                names.insert(perm.name.clone());
            }
        }

        Ok(names.into_iter().collect())
    }
}

pub struct DashboardPolicy;

#[policy]
impl DashboardPolicy {
    pub async fn view(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("dashboard.view").await
    }
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("users.view").await
    }

    pub async fn view(user: &User, _target: &User) -> laravel::Result<bool> {
        user.has_permission_to("users.view").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.has_permission_to("users.create").await
    }

    pub async fn update(user: &User, _target: &User) -> laravel::Result<bool> {
        user.has_permission_to("users.update").await
    }

    pub async fn delete(user: &User, target: &User) -> laravel::Result<Access> {
        if user.id == target.id {
            return Ok(Access::deny("You cannot delete your own account."));
        }

        if user.has_permission_to("users.delete").await? {
            Ok(Access::allow())
        } else {
            Ok(Access::deny("You do not have permission to delete users."))
        }
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
            is_active: true,
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }

    pub fn inactive(self) -> Self {
        self.state(|user, _| user.is_active(false))
    }
}
