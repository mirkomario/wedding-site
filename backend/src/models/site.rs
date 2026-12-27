use laravel::model::{create, model};
use laravel::time::{Timestamp, civil::Date};

#[model]
pub struct ProgramItem {
    pub id: i64,
    #[serde(skip)]
    pub position: i32,
    pub time_label: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub for_cake_guests: bool,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
}

#[model]
pub struct SiteSetting {
    #[serde(skip)]
    pub id: i64,
    pub venue_name: String,
    pub venue_address: Option<String>,
    pub rsvp_deadline: Option<Date>,
    pub contact: Option<String>,
    #[default]
    pub program_is_public: bool,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
}

const TIME_ZONE: &str = "Europe/Rome";

impl SiteSetting {
    pub async fn current() -> laravel::Result<Self> {
        if let Some(settings) = Self::query().order_by(Self::id).first().await? {
            return Ok(settings);
        }

        create!(SiteSetting {
            venue_name: "Villa Dolceacqua"
        })
        .await
    }

    /// Guests may answer until the end of the deadline day, Italian time.
    pub fn accepts_answers(&self) -> laravel::Result<bool> {
        let Some(deadline) = self.rsvp_deadline else {
            return Ok(true);
        };

        Ok(laravel::now().in_tz(TIME_ZONE)?.date() <= deadline)
    }
}

pub async fn program() -> laravel::Result<Vec<ProgramItem>> {
    ProgramItem::query().order_by(ProgramItem::position).get().await
}
