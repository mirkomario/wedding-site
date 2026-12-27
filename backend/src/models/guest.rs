use laravel::db::Json;
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum AgeGroup {
    Adult,
    Child,
    Baby,
    Staff,
}

impl AgeGroup {
    pub fn label(self) -> &'static str {
        match self {
            Self::Adult => "Adulto",
            Self::Child => "Bambino (3-10)",
            Self::Baby => "Baby (0-3)",
            Self::Staff => "Staff",
        }
    }
}

/// The 14 allergens caterers must declare under Regulation (EU) 1169/2011, Annex II.
const ALLERGENS: [(&str, &str); 14] = [
    ("glutine", "Glutine"),
    ("crostacei", "Crostacei"),
    ("uova", "Uova"),
    ("pesce", "Pesce"),
    ("arachidi", "Arachidi"),
    ("soia", "Soia"),
    ("latte", "Latte"),
    ("frutta_a_guscio", "Frutta a guscio"),
    ("sedano", "Sedano"),
    ("senape", "Senape"),
    ("sesamo", "Sesamo"),
    ("solfiti", "Solfiti"),
    ("lupini", "Lupini"),
    ("molluschi", "Molluschi"),
];

/// The keys alone, in the shape validation rules accept.
pub const ALLERGEN_KEYS: [&str; 14] = [
    "glutine",
    "crostacei",
    "uova",
    "pesce",
    "arachidi",
    "soia",
    "latte",
    "frutta_a_guscio",
    "sedano",
    "senape",
    "sesamo",
    "solfiti",
    "lupini",
    "molluschi",
];

pub fn allergen_label(key: &str) -> &str {
    ALLERGENS
        .iter()
        .find(|(known, _)| *known == key)
        .map_or(key, |(_, label)| label)
}

#[model]
pub struct Guest {
    pub id: i64,
    pub invitation_id: i64,
    pub dining_table_id: Option<i64>,
    pub name: String,
    pub age_group: AgeGroup,
    pub attending: Option<bool>,
    pub allergens: Json<Vec<String>>,
    pub allergy_notes: Option<String>,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
}
