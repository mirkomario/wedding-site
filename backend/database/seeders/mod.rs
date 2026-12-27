use laravel::db::seeder;
use laravel::model::create;

use crate::models::{ProgramItem, SiteSetting};

/// The starting point from the couple's questionnaire. It never overwrites what they've edited.
#[seeder(default)]
pub async fn database() -> laravel::Result<()> {
    if SiteSetting::query().exists().await? {
        return Ok(());
    }

    create!(SiteSetting {
        venue_name: "Villa Dolceacqua",
        venue_address: "Via per Galbiate 41, 23848 Oggiono (LC)",
    })
    .await?;

    let program: [(Option<&str>, &str, &str, bool); 6] = [
        (
            Some("16:30"),
            "Cerimonia",
            "Rito civile all'aperto, in villa. A celebrare sarà un nostro amico.",
            false,
        ),
        (
            None,
            "Aperitivo a bordo piscina",
            "Con l'isola del sushi. Sul tavolo degli album trovate la Polaroid: una foto e un pensiero per noi.",
            false,
        ),
        (
            Some("19:00 circa"),
            "Il tramonto",
            "Fermatevi un momento con noi a guardarlo.",
            false,
        ),
        (None, "Cena", "Tutti a tavola.", false),
        (
            None,
            "Taglio della torta",
            "Tre piani di torta, e poi la confettata.",
            true,
        ),
        (
            None,
            "Si balla",
            "Anni '80, '90 e 2000, con un po' di swing. Scarpe comode.",
            true,
        ),
    ];

    for (position, (time_label, title, description, for_cake_guests)) in (0_i32..).zip(program) {
        create!(ProgramItem {
            position: position,
            time_label: time_label.map(str::to_owned),
            title: title,
            description: description,
            for_cake_guests: for_cake_guests,
        })
        .await?;
    }

    Ok(())
}
