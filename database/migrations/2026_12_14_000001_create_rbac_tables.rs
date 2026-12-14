use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.boolean("is_active").default(true);
        })
        .await?;

    tx.schema()
        .create("roles", |table| {
            table.id();
            table.string("name");
            table.string("guard_name").default("web");
            table.string("description").nullable();
            table.timestamps();

            table.unique(["name", "guard_name"]);
        })
        .await?;

    tx.schema()
        .create("permissions", |table| {
            table.id();
            table.string("name");
            table.string("guard_name").default("web");
            table.string("group_name").default("general");
            table.string("description").nullable();
            table.timestamps();

            table.unique(["name", "guard_name"]);
        })
        .await?;

    tx.schema()
        .create("role_has_permissions", |table| {
            table.foreign_id("permission_id").constrained().cascade_on_delete();
            table.foreign_id("role_id").constrained().cascade_on_delete();

            table.unique(["permission_id", "role_id"]);
        })
        .await?;

    tx.schema()
        .create("model_has_roles", |table| {
            table.foreign_id("role_id").constrained().cascade_on_delete();
            table.morphs("model");

            table.unique(["role_id", "model_id", "model_type"]);
        })
        .await?;

    tx.schema()
        .create("model_has_permissions", |table| {
            table.foreign_id("permission_id").constrained().cascade_on_delete();
            table.morphs("model");

            table.unique(["permission_id", "model_id", "model_type"]);
        })
        .await
}
