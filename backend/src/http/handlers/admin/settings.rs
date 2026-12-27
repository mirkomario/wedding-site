use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{ProgramItem, SiteSetting, program};

#[derive(Serialize)]
pub struct SettingsView {
    #[serde(flatten)]
    settings: SiteSetting,
    program: Vec<ProgramItem>,
}

#[laravel::input(fills = SiteSetting)]
#[validate(authenticated)]
pub struct SaveSettings {
    #[validate(required, max_length(120))]
    pub venue_name: String,
    #[validate(max_length(200))]
    pub venue_address: Option<String>,
    pub rsvp_deadline: Option<Date>,
    #[validate(max_length(200))]
    pub contact: Option<String>,
    pub program_is_public: bool,
    #[fill(skip)]
    #[validate(max_items(40))]
    pub program: Vec<SaveProgramItem>,
}

#[laravel::input]
pub struct SaveProgramItem {
    #[validate(max_length(30))]
    pub time_label: Option<String>,
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(max_length(600))]
    pub description: Option<String>,
    pub for_cake_guests: bool,
}

pub async fn show() -> laravel::Result<Json<SettingsView>> {
    Ok(Json(SettingsView {
        settings: SiteSetting::current().await?,
        program: program().await?,
    }))
}

/// The panel edits the program as one list, so saving replaces it in the order it arrives.
pub async fn update(Valid(form): Valid<SaveSettings>) -> laravel::Result<Json<SettingsView>> {
    let mut settings = SiteSetting::current().await?;

    db::transaction(async |_| {
        update!(settings { ..&form }).await?;

        ProgramItem::query().delete().await?;

        for (position, item) in (0_i32..).zip(&form.program) {
            create!(ProgramItem {
                position: position,
                time_label: item.time_label.clone(),
                title: &item.title,
                description: item.description.clone(),
                for_cake_guests: item.for_cake_guests,
            })
            .await?;
        }

        Ok(())
    })
    .await?;

    show().await
}
