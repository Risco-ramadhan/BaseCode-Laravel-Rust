use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn login_page_renders_for_guests(app: Application) {
    app.get("/login")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Auth/Login");
}

#[laravel::test]
async fn active_user_can_log_in_and_out(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { password: "password", is_active: true }).await?;

    let response = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;

    response.assert_redirect_to("/admin").assert_authenticated_as(&user);

    app.post("/logout")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/login")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn inactive_user_cannot_log_in(app: Application) -> laravel::Result<()> {
    let user = User::factory().inactive().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect()
        .assert_invalid(&["email"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn invalid_password_is_rejected(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "wrong-password")])
        .await
        .assert_redirect()
        .assert_invalid(&["email"])
        .assert_guest();

    Ok(())
}
