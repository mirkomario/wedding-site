use std::collections::HashMap;

use laravel::prelude::*;

use crate::models::{DiningTable, Guest, Invitation, InvitationKind, allergen_label};

/// A guest list for the caterer. Semicolons and the BOM make it open correctly in Italian Excel.
pub async fn show() -> laravel::Result<impl IntoResponse> {
    let tables: HashMap<i64, String> = DiningTable::all()
        .await?
        .into_iter()
        .map(|table| (table.id, table.name))
        .collect();

    let invitations: HashMap<i64, Invitation> = Invitation::all()
        .await?
        .into_iter()
        .map(|invitation| (invitation.id, invitation))
        .collect();

    let mut guests = Guest::all().await?;
    guests.sort_by_key(|guest| guest.name.to_lowercase());

    let mut csv = String::from("\u{feff}Nome;Invito;Invitato a;Fascia;Risposta;Tavolo;Allergeni;Note\r\n");

    for guest in &guests {
        let invitation = invitations.get(&guest.invitation_id);

        let row = [
            guest.name.clone(),
            invitation
                .map(|invitation| invitation.label.clone())
                .unwrap_or_default(),
            match invitation.map(|invitation| invitation.kind) {
                Some(InvitationKind::Cake) => "Solo torta".to_owned(),
                _ => "Tutta la giornata".to_owned(),
            },
            guest.age_group.label().to_owned(),
            match guest.attending {
                Some(true) => "Viene",
                Some(false) => "Non viene",
                None => "In attesa",
            }
            .to_owned(),
            guest
                .dining_table_id
                .and_then(|id| tables.get(&id).cloned())
                .unwrap_or_default(),
            guest
                .allergens
                .iter()
                .map(|key| allergen_label(key))
                .collect::<Vec<_>>()
                .join(", "),
            guest.allergy_notes.clone().unwrap_or_default(),
        ];

        csv.push_str(&row.map(|value| cell(&value)).join(";"));
        csv.push_str("\r\n");
    }

    Ok((
        [
            ("content-type", "text/csv; charset=utf-8"),
            ("content-disposition", "attachment; filename=\"invitati.csv\""),
        ],
        csv,
    ))
}

/// Guests write some of these values, so a leading `=` must not become a spreadsheet formula.
fn cell(value: &str) -> String {
    let guard = if value.starts_with(['=', '+', '-', '@', '\t', '\r']) {
        "'"
    } else {
        ""
    };

    format!("\"{guard}{}\"", value.replace('"', "\"\""))
}
