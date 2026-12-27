use std::collections::HashSet;

use laravel::db;
use laravel::http::{NoContent, StatusCode};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::public::record_answer;
use crate::models::{ALLERGEN_KEYS, AgeGroup, Guest, Invitation, InvitationKind};

#[laravel::input]
#[validate(authenticated)]
pub struct SaveInvitation {
    #[validate(required, max_length(120))]
    label: String,
    kind: InvitationKind,
    #[validate(max_length(1000))]
    private_note: Option<String>,
    #[validate(required, max_items(30))]
    guests: Vec<SaveGuest>,
}

/// An `id` keeps an existing guest, along with their table. Guests left out are removed.
#[laravel::input]
pub struct SaveGuest {
    id: Option<i64>,
    #[validate(required, max_length(120))]
    name: String,
    age_group: AgeGroup,
    attending: Option<bool>,
    #[serde(default)]
    #[validate(max_items(14))]
    allergens: Vec<String>,
    #[validate(max_length(500))]
    allergy_notes: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ImportInvitations {
    #[validate(required, max_items(300))]
    invitations: Vec<ImportedInvitation>,
}

#[laravel::input]
pub struct ImportedInvitation {
    #[validate(required, max_length(120))]
    label: String,
    kind: InvitationKind,
    #[validate(max_length(1000))]
    private_note: Option<String>,
    #[validate(required, max_items(30))]
    guests: Vec<ImportedGuest>,
}

#[laravel::input]
pub struct ImportedGuest {
    #[validate(required, max_length(120))]
    name: String,
    age_group: AgeGroup,
    #[serde(default)]
    #[validate(max_items(14), each(one_of(ALLERGEN_KEYS)))]
    allergens: Vec<String>,
    #[validate(max_length(500))]
    allergy_notes: Option<String>,
}

/// The first invitation keeps its code. The others disappear once their guests have moved.
#[laravel::input]
#[validate(authenticated)]
pub struct MergeInvitations {
    #[validate(min_items(2), max_items(30), distinct)]
    ids: Vec<i64>,
    #[validate(required, max_length(120))]
    label: String,
}

pub async fn index() -> laravel::Result<Json<Vec<Invitation>>> {
    let mut invitations = Invitation::query()
        .with(Invitation::guests)
        .order_by(Invitation::label)
        .get()
        .await?;

    invitations.sort_by_key(|invitation| invitation.label.to_lowercase());

    Ok(Json(invitations))
}

pub async fn store(Valid(form): Valid<SaveInvitation>) -> laravel::Result<(StatusCode, Json<Invitation>)> {
    let invitation = db::transaction(async |_| {
        let mut invitation = create!(Invitation {
            code: Invitation::new_code(),
            label: &form.label,
            kind: form.kind,
            private_note: form.private_note.clone(),
        })
        .await?;

        save_guests(&mut invitation, &form.guests).await?;

        Ok(invitation)
    })
    .await?;

    Ok((StatusCode::CREATED, Json(with_guests(&invitation).await?)))
}

pub async fn update(
    mut invitation: Invitation,
    Valid(form): Valid<SaveInvitation>,
) -> laravel::Result<Json<Invitation>> {
    db::transaction(async |_| {
        update!(invitation {
            label: &form.label,
            kind: form.kind,
            private_note: form.private_note.clone(),
        })
        .await?;

        save_guests(&mut invitation, &form.guests).await
    })
    .await?;

    Ok(Json(with_guests(&invitation).await?))
}

pub async fn destroy(invitation: Invitation) -> laravel::Result<NoContent> {
    invitation.delete().await?;

    Ok(NoContent)
}

pub async fn import(Valid(form): Valid<ImportInvitations>) -> laravel::Result<(StatusCode, Json<usize>)> {
    db::transaction(async |_| {
        for imported in &form.invitations {
            let invitation = create!(Invitation {
                code: Invitation::new_code(),
                label: &imported.label,
                kind: imported.kind,
                private_note: imported.private_note.clone(),
            })
            .await?;

            for guest in &imported.guests {
                create!(Guest {
                    invitation_id: invitation.id,
                    name: &guest.name,
                    age_group: guest.age_group,
                    allergens: guest.allergens.clone(),
                    allergy_notes: guest.allergy_notes.clone(),
                })
                .await?;
            }
        }

        Ok(())
    })
    .await?;

    Ok((StatusCode::CREATED, Json(form.invitations.len())))
}

pub async fn merge(Valid(form): Valid<MergeInvitations>) -> laravel::Result<Json<Invitation>> {
    let mut invitations = Vec::new();

    for id in &form.ids {
        invitations.push(Invitation::find_or_fail(*id).await?);
    }

    let mut kept = invitations.remove(0);

    if invitations.iter().any(|other| other.kind != kept.kind) {
        invalid!(ids => "Gli inviti per tutta la giornata e quelli solo per la torta non si possono unire.");
    }

    let mut notes: Vec<String> = Vec::new();

    for invitation in std::iter::once(&kept).chain(&invitations) {
        for note in invitation.private_note.iter().flat_map(|note| note.split(", ")) {
            if !notes.iter().any(|known| known == note) {
                notes.push(note.to_owned());
            }
        }
    }

    let notes = (!notes.is_empty()).then(|| notes.join(", "));
    let others: Vec<i64> = invitations.iter().map(|other| other.id).collect();

    db::transaction(async |_| {
        update!(Guest::query().filter(Guest::invitation_id.is_in(&others)) {
            invitation_id: kept.id,
        })
        .await?;

        Invitation::query()
            .filter(Invitation::id.is_in(&others))
            .delete()
            .await?;

        let someone_has_to_answer = Guest::query()
            .filter(Guest::invitation_id.eq(kept.id))
            .filter(Guest::attending.is_null())
            .exists()
            .await?;

        update!(kept {
            label: &form.label,
            private_note: notes.clone()
        })
        .await?;

        if someone_has_to_answer {
            update!(kept {
                responded_at: None::<laravel::time::Timestamp>
            })
            .await?;
        }

        Ok(())
    })
    .await?;

    Ok(Json(with_guests(&kept).await?))
}

async fn save_guests(invitation: &mut Invitation, guests: &[SaveGuest]) -> laravel::Result<()> {
    let existing = Guest::query()
        .filter(Guest::invitation_id.eq(invitation.id))
        .get()
        .await?;

    let kept: HashSet<i64> = guests.iter().filter_map(|guest| guest.id).collect();

    for guest in &existing {
        if !kept.contains(&guest.id) {
            Guest::destroy([guest.id]).await?;
        }
    }

    for input in guests {
        let current = existing.iter().find(|guest| Some(guest.id) == input.id).cloned();

        let mut guest = match current {
            Some(mut guest) => {
                update!(guest {
                    name: &input.name,
                    age_group: input.age_group
                })
                .await?;
                guest
            }
            None => {
                create!(Guest {
                    invitation_id: invitation.id,
                    name: &input.name,
                    age_group: input.age_group,
                    allergens: Vec::<String>::new(),
                })
                .await?
            }
        };

        // Guests invited only for the cake have no seat at dinner...
        if invitation.kind == InvitationKind::Cake {
            update!(guest {
                dining_table_id: None::<i64>
            })
            .await?;
        }

        record_answer(
            &mut guest,
            input.attending,
            &input.allergens,
            input.allergy_notes.clone(),
        )
        .await?;
    }

    let everyone_answered = guests.iter().all(|guest| guest.attending.is_some());

    if !everyone_answered {
        update!(invitation {
            responded_at: None::<laravel::time::Timestamp>
        })
        .await?;
    } else if invitation.responded_at.is_none() {
        update!(invitation {
            responded_at: laravel::now()
        })
        .await?;
    }

    Ok(())
}

async fn with_guests(invitation: &Invitation) -> laravel::Result<Invitation> {
    Invitation::query()
        .with(Invitation::guests)
        .find_or_fail(invitation.id)
        .await
}
