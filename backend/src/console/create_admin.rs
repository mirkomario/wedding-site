use laravel::console::{Console, command};
use laravel::model::{create, update};

use crate::models::User;

/// Crea l'accesso al pannello sposi, o ne cambia la password se l'email esiste già.
#[command("sposi:accesso")]
async fn create_admin(console: &mut Console) -> laravel::Result<()> {
    let name = console.ask("Nome").required(true).await?;
    let email = console.ask("Email").required(true).await?.to_lowercase();
    let password = console
        .password("Password (almeno 10 caratteri)")
        .required(true)
        .validate(|password: &String| {
            if password.chars().count() >= 10 {
                Ok(())
            } else {
                Err("Servono almeno 10 caratteri.")
            }
        })
        .await?;

    match User::first_where(User::email.eq(&email)).await? {
        Some(mut user) => {
            update!(user {
                name: &name,
                password: &password
            })
            .await?;
            console.success("Password aggiornata.");
        }
        None => {
            create!(User {
                name: &name,
                email: &email,
                password: &password
            })
            .await?;
            console.success("Accesso creato.");
        }
    }

    Ok(())
}
