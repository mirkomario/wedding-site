use std::collections::HashSet;

use laravel::db;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{AgeGroup, Guest, Invitation, InvitationKind, ProgramItem, SiteSetting, program};

#[derive(Serialize)]
pub struct SiteView {
    #[serde(flatten)]
    settings: SiteSetting,
    program: Vec<ProgramItem>,
}

/// What a guest may see about their own invitation. Tables and private notes stay with the couple.
#[derive(Serialize)]
pub struct InvitationView {
    label: String,
    kind: InvitationKind,
    responded: bool,
    accepts_answers: bool,
    guests: Vec<GuestView>,
    site: SiteView,
}

#[derive(Serialize)]
struct GuestView {
    id: i64,
    name: String,
    age_group: AgeGroup,
    attending: Option<bool>,
    allergens: Vec<String>,
    allergy_notes: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct Answer {
    #[validate(required, max_items(30), distinct(id))]
    guests: Vec<GuestAnswer>,
}

#[laravel::input]
pub struct GuestAnswer {
    id: i64,
    attending: bool,
    #[serde(default)]
    #[validate(
        max_items(14),
        distinct,
        each(one_of([
            "glutine", "crostacei", "uova", "pesce", "arachidi", "soia", "latte",
            "frutta_a_guscio", "sedano", "senape", "sesamo", "solfiti", "lupini", "molluschi",
        ]))
    )]
    allergens: Vec<String>,
    #[validate(max_length(500))]
    allergy_notes: Option<String>,
}

pub async fn site() -> laravel::Result<Json<SiteView>> {
    let settings = SiteSetting::current().await?;

    let program = if settings.program_is_public {
        program().await?
    } else {
        Vec::new()
    };

    Ok(Json(SiteView { settings, program }))
}

pub async fn show(invitation: Invitation) -> laravel::Result<Json<InvitationView>> {
    Ok(Json(view(&invitation).await?))
}

pub async fn answer(mut invitation: Invitation, Valid(form): Valid<Answer>) -> laravel::Result<Json<InvitationView>> {
    if !SiteSetting::current().await?.accepts_answers()? {
        invalid!(guests => "Il termine per rispondere è passato. Scrivete direttamente agli sposi.");
    }

    db::transaction(async |_| {
        let guests = invitation_guests(&invitation).await?;

        let expected: HashSet<i64> = guests.iter().map(|guest| guest.id).collect();
        let answered: HashSet<i64> = form.guests.iter().map(|guest| guest.id).collect();

        if expected != answered {
            invalid!(guests => "L'invito è stato aggiornato. Ricaricate la pagina e rispondete per tutti.");
        }

        for mut guest in guests {
            let Some(answer) = form.guests.iter().find(|answer| answer.id == guest.id) else {
                continue;
            };

            record_answer(
                &mut guest,
                Some(answer.attending),
                &answer.allergens,
                answer.allergy_notes.clone(),
            )
            .await?;
        }

        update!(invitation {
            responded_at: laravel::now()
        })
        .await?;

        Ok(())
    })
    .await?;

    Ok(Json(view(&invitation).await?))
}

/// Someone who isn't coming needs no menu and frees their seat.
pub async fn record_answer(
    guest: &mut Guest,
    attending: Option<bool>,
    allergens: &[String],
    allergy_notes: Option<String>,
) -> laravel::Result<()> {
    if attending == Some(false) {
        update!(guest {
            attending: false,
            allergens: Vec::<String>::new(),
            allergy_notes: None::<String>,
            dining_table_id: None::<i64>,
        })
        .await?;
    } else {
        update!(guest {
            attending: attending,
            allergens: allergens.to_vec(),
            allergy_notes: allergy_notes,
        })
        .await?;
    }

    Ok(())
}

async fn invitation_guests(invitation: &Invitation) -> laravel::Result<Vec<Guest>> {
    Guest::query()
        .filter(Guest::invitation_id.eq(invitation.id))
        .order_by(Guest::id)
        .get()
        .await
}

async fn view(invitation: &Invitation) -> laravel::Result<InvitationView> {
    let settings = SiteSetting::current().await?;
    let mut program = program().await?;

    if invitation.kind == InvitationKind::Cake {
        program.retain(|item| item.for_cake_guests);
    }

    let guests = invitation_guests(invitation)
        .await?
        .into_iter()
        .map(|guest| GuestView {
            id: guest.id,
            name: guest.name,
            age_group: guest.age_group,
            attending: guest.attending,
            allergens: guest.allergens.to_vec(),
            allergy_notes: guest.allergy_notes,
        })
        .collect();

    Ok(InvitationView {
        label: invitation.label.clone(),
        kind: invitation.kind,
        responded: invitation.responded_at.is_some(),
        accepts_answers: settings.accepts_answers()?,
        guests,
        site: SiteView { settings, program },
    })
}
