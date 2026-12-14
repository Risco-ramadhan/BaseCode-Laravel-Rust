use app::models::{Permission, Role, User};
use app::seeders;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn super_admin_bypasses_all_permission_checks(app: Application) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let user = User::factory().create().await?;
    let super_admin = Role::first_where(Role::name.eq("super-admin"))
        .await?
        .expect("super-admin role should be seeded");
    user.roles().sync([super_admin.id]).await?;

    app.get("/admin")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Dashboard");

    app.get("/admin/users")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Users/Index");

    app.get("/admin/roles")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Roles/Index");

    app.get("/admin/permissions")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Permissions/Index");

    Ok(())
}

#[laravel::test]
async fn viewer_cannot_access_user_role_or_permission_management(app: Application) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let user = User::factory().create().await?;
    let viewer = Role::first_where(Role::name.eq("viewer"))
        .await?
        .expect("viewer role should be seeded");
    user.roles().sync([viewer.id]).await?;

    app.get("/admin").acting_as(&user).await.assert_ok();
    app.get("/admin/users").acting_as(&user).await.assert_forbidden();
    app.get("/admin/roles").acting_as(&user).await.assert_forbidden();
    app.get("/admin/permissions").acting_as(&user).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn direct_permission_grants_access_without_a_role(app: Application) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let user = User::factory().create().await?;
    let perm = Permission::first_where(Permission::name.eq("permissions.view"))
        .await?
        .expect("permissions.view should be seeded");

    user.permissions().sync([perm.id]).await?;

    assert!(user.has_permission_to("permissions.view").await?);
    assert!(!user.has_permission_to("users.view").await?);

    app.get("/admin/permissions").acting_as(&user).await.assert_ok();
    app.get("/admin/users").acting_as(&user).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn admin_can_create_update_and_delete_users_with_roles_and_direct_permissions(
    app: Application,
) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let admin = User::factory().create().await?;
    let admin_role = Role::first_where(Role::name.eq("admin")).await?.expect("admin role");
    let viewer_role = Role::first_where(Role::name.eq("viewer")).await?.expect("viewer role");
    let direct_perm = Permission::first_where(Permission::name.eq("roles.view"))
        .await?
        .expect("roles.view permission");

    admin.roles().sync([admin_role.id]).await?;

    app.post("/admin/users")
        .acting_as(&admin)
        .json(json!({
            "name": "Budi Santoso",
            "email": "budi@example.com",
            "password": "password123",
            "is_active": true,
            "role_ids": [viewer_role.id],
            "permission_ids": [direct_perm.id],
        }))
        .await
        .assert_redirect_to("/admin/users");

    let created = User::first_where(User::email.eq("budi@example.com"))
        .await?
        .expect("created user");

    assert!(created.has_role("viewer").await?);
    assert!(created.has_direct_permission("roles.view").await?);
    assert!(created.has_permission_to("dashboard.view").await?);
    assert!(created.has_permission_to("roles.view").await?);

    app.put(format!("/admin/users/{}", created.id))
        .acting_as(&admin)
        .json(json!({
            "name": "Budi Updated",
            "email": "budi@example.com",
            "password": null,
            "is_active": true,
            "role_ids": [],
            "permission_ids": [],
        }))
        .await
        .assert_redirect_to("/admin/users");

    assert!(!created.has_role("viewer").await?);
    assert!(!created.has_permission_to("roles.view").await?);

    app.delete(format!("/admin/users/{}", admin.id))
        .acting_as(&admin)
        .await
        .assert_forbidden();

    app.delete(format!("/admin/users/{}", created.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/users");

    app.assert_model_missing(&created).await;

    Ok(())
}

#[laravel::test]
async fn admin_can_manage_roles_and_sync_permissions_and_protect_super_admin(app: Application) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let admin = User::factory().create().await?;
    let super_admin = Role::first_where(Role::name.eq("super-admin"))
        .await?
        .expect("super-admin role");
    let admin_role = Role::first_where(Role::name.eq("admin")).await?.expect("admin role");
    let perm = Permission::first_where(Permission::name.eq("users.view"))
        .await?
        .expect("users.view");

    admin.roles().sync([admin_role.id]).await?;

    app.post("/admin/roles")
        .acting_as(&admin)
        .json(json!({
            "name": "auditor",
            "guard_name": "web",
            "description": "Audit access",
            "permission_ids": [perm.id],
        }))
        .await
        .assert_redirect_to("/admin/roles");

    let auditor = Role::first_where(Role::name.eq("auditor"))
        .await?
        .expect("auditor role");
    assert_eq!(auditor.permissions().count().await?, 1);

    app.delete(format!("/admin/roles/{}", super_admin.id))
        .acting_as(&admin)
        .await
        .assert_forbidden();

    app.delete(format!("/admin/roles/{}", auditor.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/roles");

    app.assert_model_missing(&auditor).await;

    Ok(())
}

#[laravel::test]
async fn super_admin_can_generate_permission_batch_and_delete_permission(app: Application) -> laravel::Result<()> {
    app.seed(seeders::rbac).await;

    let super_user = create!(User::factory() {}).await?;
    let super_admin = Role::first_where(Role::name.eq("super-admin"))
        .await?
        .expect("super-admin");
    super_user.roles().sync([super_admin.id]).await?;

    app.post("/admin/permission-batches")
        .acting_as(&super_user)
        .json(json!({
            "resource": "invoices",
            "actions": ["view", "create", "update", "delete"],
        }))
        .await
        .assert_redirect_to("/admin/permissions");

    app.assert_database_has(
        "permissions",
        json!({ "name": "invoices.view", "group_name": "invoices" }),
    )
    .await;
    app.assert_database_has(
        "permissions",
        json!({ "name": "invoices.delete", "group_name": "invoices" }),
    )
    .await;

    let perm = Permission::first_where(Permission::name.eq("invoices.delete"))
        .await?
        .expect("invoices.delete");

    app.delete(format!("/admin/permissions/{}", perm.id))
        .acting_as(&super_user)
        .await
        .assert_redirect_to("/admin/permissions");

    app.assert_model_missing(&perm).await;

    Ok(())
}
