use laravel::foundation::ApplicationBuilder;
use laravel::{Application, model};

use crate::models::User;
use crate::routes;

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_routing(|routing, _| {
            routing.web(routes::web::routes).api(routes::api::routes).health("/up");
        })
        .with_middleware(|middleware, config| {
            middleware.stateful_api();

            // Browsers use the public domain, and Next calls this server by its Compose name...
            middleware.trust_hosts([public_host(&config.app.url), "api".to_owned()]);

            // Only Caddy and Next can reach this server, over the private Docker network...
            middleware.trust_proxies(["127.0.0.1", "172.16.0.0/12", "192.168.0.0/16", "10.0.0.0/8"]);
            middleware.trust_forwarded_headers(["X-Forwarded-For", "X-Forwarded-Proto"]);
        })
}

fn public_host(url: &str) -> String {
    let without_scheme = url.split_once("://").map_or(url, |(_, rest)| rest);

    without_scheme.split(['/', ':']).next().unwrap_or_default().to_owned()
}

pub fn create() -> Application {
    configure().create()
}
