use laravel::http::{NoContent, StatusCode};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{DiningTable, Guest};

#[laravel::input(fills = DiningTable)]
#[validate(authenticated)]
pub struct SaveTable {
    #[validate(required, max_length(60))]
    pub name: String,
    #[validate(min_value(1), max_value(40))]
    pub seats: i32,
}

pub async fn index() -> laravel::Result<Json<Vec<DiningTable>>> {
    let tables = DiningTable::query().order_by(DiningTable::id).get().await?;

    Ok(Json(tables))
}

pub async fn store(Valid(form): Valid<SaveTable>) -> laravel::Result<(StatusCode, Json<DiningTable>)> {
    let table = create!(DiningTable { ..form }).await?;

    Ok((StatusCode::CREATED, Json(table)))
}

pub async fn update(mut table: DiningTable, Valid(form): Valid<SaveTable>) -> laravel::Result<Json<DiningTable>> {
    let seated = Guest::query()
        .filter(Guest::dining_table_id.eq(table.id))
        .count()
        .await?;

    if i64::from(form.seats) < i64::try_from(seated).unwrap_or(i64::MAX) {
        invalid!(seats => format!("A questo tavolo ci sono già {seated} persone. Spostatene qualcuna prima di ridurre i posti."));
    }

    update!(table { ..form }).await?;

    Ok(Json(table))
}

pub async fn destroy(table: DiningTable) -> laravel::Result<NoContent> {
    table.delete().await?;

    Ok(NoContent)
}
