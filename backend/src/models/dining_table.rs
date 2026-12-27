use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct DiningTable {
    pub id: i64,
    pub name: String,
    pub seats: i32,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
}
