use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{auth, dashboard, permission_batches, permissions, roles, users};

pub fn routes(route: &mut Router) {
    route.redirect("/", "/admin");

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", auth::logout);

        route.prefix("/admin").group(|route| {
            route.get("/", dashboard::show);

            route.get("/users", users::index);
            route.post("/users", users::store);
            route.put("/users/{user}", users::update);
            route.delete("/users/{user}", users::destroy);

            route.get("/roles", roles::index);
            route.post("/roles", roles::store);
            route.put("/roles/{role}", roles::update);
            route.delete("/roles/{role}", roles::destroy);

            route.get("/permissions", permissions::index);
            route.post("/permissions", permissions::store);
            route.put("/permissions/{permission}", permissions::update);
            route.delete("/permissions/{permission}", permissions::destroy);
            route.post("/permission-batches", permission_batches::store);
        });
    });

    route.fallback(async || laravel::abort(404));
}
