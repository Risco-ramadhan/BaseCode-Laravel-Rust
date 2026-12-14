use laravel::testing::prelude::*;

#[laravel::test]
async fn root_redirects_to_admin_and_guests_redirect_to_login(app: Application) {
    app.get("/").await.assert_redirect_to("/admin");
    app.get("/admin").await.assert_redirect_to("/login");
}
