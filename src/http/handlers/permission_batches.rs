use laravel::inertia;
use laravel::model::row;
use laravel::prelude::*;

use crate::http::handlers::permissions;
use crate::models::{Permission, PermissionPolicy};

#[laravel::input]
#[validate(authorize(PermissionPolicy::create))]
pub struct StorePermissionBatch {
    #[transform(lowercase)]
    #[validate(required, max_length(60), regex(r"\A[a-z0-9][a-z0-9\-_]*\z"))]
    pub resource: String,
    #[serde(default = "default_actions")]
    #[validate(
        required,
        min_items(1),
        max_items(10),
        each(one_of("view", "create", "update", "delete", "export"))
    )]
    pub actions: Vec<String>,
}

fn default_actions() -> Vec<String> {
    ["view", "create", "update", "delete"]
        .into_iter()
        .map(str::to_owned)
        .collect()
}

pub async fn store(Valid(form): Valid<StorePermissionBatch>) -> laravel::Result<Redirect> {
    let rows = form.actions.iter().map(|action| {
        let name = format!("{}.{}", form.resource, action);
        let description = format!("{} {}", capitalize(action), form.resource);
        row!(Permission {
            name,
            guard_name: "web",
            group_name: &form.resource,
            description: Some(description),
        })
    });

    Permission::upsert(
        rows,
        (Permission::name, Permission::guard_name),
        (Permission::group_name, Permission::description),
    )
    .await?;

    inertia::flash("toast", format!("Generated CRUD permissions for '{}'.", form.resource))?;

    Ok(redirect!(permissions::index))
}

fn capitalize(value: &str) -> String {
    let mut chars = value.chars();
    match chars.next() {
        Some(first) => format!("{}{}", first.to_uppercase(), chars.as_str()),
        None => String::new(),
    }
}
