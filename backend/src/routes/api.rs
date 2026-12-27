use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::admin::{guest_exports, invitations, seating, settings, tables};
use crate::http::handlers::{public, session};

pub fn routes(route: &mut Router) {
    route.get("/site", public::site);
    // Next asks for these pages on every guest's behalf, so they share this limit...
    route
        .get("/i/{invitation:code}", public::show)
        .middleware(Throttle::per_minute(600).bucket("invitations"));
    route
        .put("/i/{invitation:code}", public::answer)
        .middleware(Throttle::per_minute(30).bucket("answers"));

    route.middleware(Authenticate).group(|route| {
        route.get("/session", session::show);

        route.prefix("/admin").group(|route| {
            route.get("/invitations", invitations::index);
            route.post("/invitations", invitations::store);
            route.post("/invitations/import", invitations::import);
            route.post("/invitations/merge", invitations::merge);
            route.put("/invitations/{invitation}", invitations::update);
            route.delete("/invitations/{invitation}", invitations::destroy);

            route.get("/tables", tables::index);
            route.post("/tables", tables::store);
            route.put("/tables/{dining_table}", tables::update);
            route.delete("/tables/{dining_table}", tables::destroy);
            route.put("/seating", seating::update);

            route.get("/settings", settings::show);
            route.put("/settings", settings::update);
            route.get("/guests.csv", guest_exports::show);
        });
    });
}
