use laravel::db;
use laravel::http::NoContent;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{DiningTable, Guest, Invitation, InvitationKind};

#[laravel::input]
#[validate(authenticated)]
pub struct Seat {
    #[validate(required, max_items(200), distinct)]
    guest_ids: Vec<i64>,
    table_id: Option<i64>,
}

/// Seats several guests together, or frees their seats when there's no table.
pub async fn update(Valid(form): Valid<Seat>) -> laravel::Result<NoContent> {
    db::transaction(async |_| {
        if let Some(table_id) = form.table_id {
            check_table(table_id, &form.guest_ids).await?;
        }

        update!(Guest::query().filter(Guest::id.is_in(&form.guest_ids)) {
            dining_table_id: form.table_id,
        })
        .await?;

        Ok(())
    })
    .await?;

    Ok(NoContent)
}

async fn check_table(table_id: i64, guest_ids: &[i64]) -> laravel::Result<()> {
    let table = DiningTable::find_or_fail(table_id).await?;

    let cake_only = Invitation::query()
        .filter(Invitation::kind.eq(InvitationKind::Cake))
        .select_column(Invitation::id);

    let not_dining = Guest::query()
        .filter(Guest::id.is_in(guest_ids))
        .filter(Guest::invitation_id.is_in(cake_only) | Guest::attending.eq(false))
        .exists()
        .await?;

    if not_dining {
        invalid!(guest_ids => "Al tavolo può sedere solo chi è invitato alla cena e non ha risposto no.");
    }

    let already_there = Guest::query()
        .filter(Guest::dining_table_id.eq(table_id))
        .filter(Guest::id.is_not_in(guest_ids))
        .count()
        .await?;

    let free = usize::try_from(table.seats)
        .unwrap_or(0)
        .saturating_sub(usize::try_from(already_there).unwrap_or(usize::MAX));

    if guest_ids.len() > free {
        let places = match free {
            0 => "non ci sono più posti".to_owned(),
            1 => "resta 1 posto".to_owned(),
            free => format!("restano {free} posti"),
        };

        invalid!(table_id => format!("Al tavolo {} {places}.", table.name));
    }

    Ok(())
}
