use laravel::model::{HasMany, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::Guest;

/// Guests are invited to the whole day, or only from the cake onwards.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum InvitationKind {
    Day,
    Cake,
}

#[model]
pub struct Invitation {
    pub id: i64,
    pub code: String,
    pub label: String,
    pub kind: InvitationKind,
    pub private_note: Option<String>,
    pub responded_at: Option<Timestamp>,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,

    #[has_many]
    pub guests: HasMany<Guest>,
}

/// No 0/O, 1/I/L or U, so a code can still be read out loud or typed from paper...
const CODE_ALPHABET: &[u8] = b"23456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH: usize = 12;

impl Invitation {
    pub fn new_code() -> String {
        let mut code = String::with_capacity(CODE_LENGTH);

        while code.len() < CODE_LENGTH {
            for byte in laravel::str::random(32).bytes() {
                let upper = byte.to_ascii_uppercase();

                if byte == upper && CODE_ALPHABET.contains(&upper) && code.len() < CODE_LENGTH {
                    code.push(char::from(upper));
                }
            }
        }

        code
    }
}
