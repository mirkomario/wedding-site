use laravel::auth::Authenticate;
use laravel::http::NoContent;
use laravel::prelude::*;

use crate::http::handlers::session;

/// Signing in needs a session and CSRF protection, which only the `web` group provides.
/// The URIs keep the `/api` prefix so a proxy can send everything under it to this server.
pub fn routes(route: &mut Router) {
    route.get("/api/csrf", async || NoContent);
    route.post("/api/session", session::store);
    route.delete("/api/session", session::destroy).middleware(Authenticate);
}
