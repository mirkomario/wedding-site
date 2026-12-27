use laravel::db::seeder;
use laravel::model::create;

use crate::models::{ProgramItem, SiteSetting, program};

/// The starting point from the venue's sheet. It never overwrites what the couple has edited.
#[seeder(default)]
pub async fn database() -> laravel::Result<()> {
    if !SiteSetting::query().exists().await? {
        create!(SiteSetting {
            venue_name: "Villa Dolceacqua",
            venue_address: "Via per Galbiate 41, 23848 Oggiono (LC)",
        })
        .await?;

        return create_program().await;
    }

    if is_first_draft(&program().await?) {
        ProgramItem::query().delete().await?;
        create_program().await?;
    }

    Ok(())
}

/// The first draft came before the venue's sheet, so an untouched copy of it is out of date...
fn is_first_draft(items: &[ProgramItem]) -> bool {
    let titles: Vec<&str> = items.iter().map(|item| item.title.as_str()).collect();

    titles
        == [
            "Cerimonia",
            "Aperitivo a bordo piscina",
            "Il tramonto",
            "Cena",
            "Taglio della torta",
            "Si balla",
        ]
        && items[1]
            .description
            .as_deref()
            .is_some_and(|text| text.starts_with("Con l'isola del sushi."))
}

async fn create_program() -> laravel::Result<()> {
    let items: [(&str, &str, &str, bool); 6] = [
        (
            "16:00",
            "Benvenuti in villa",
            "Il cancello è aperto e c'è un welcome drink ad aspettarvi. Anche chi arriva a quattro zampe trova acqua e snack.",
            false,
        ),
        (
            "16:30",
            "Cerimonia",
            "Rito civile in villa, celebrato da un nostro amico.",
            false,
        ),
        (
            "17:00",
            "Aperitivo",
            "Buffet all'aperto. Al tavolo delle Polaroid lasciateci una foto e un pensiero.",
            false,
        ),
        (
            "18:30",
            "Tutti a tavola",
            "Tortello piacentino alla salvia, risotto alla crema di zafferano con fiori di zucchina, filetto di maialino con salsa alle prugne. Per chi non mangia carne, branzino in crosta di patate.",
            false,
        ),
        (
            "21:00",
            "Taglio della torta",
            "Torta con chantilly e fragole, lancio del bouquet, buffet di dolci e frutta.",
            true,
        ),
        (
            "22:00",
            "Si balla",
            "Musica fino a mezzanotte e mezza, open bar con i nostri due drink alle spezie, confettata.",
            true,
        ),
    ];

    for (position, (time_label, title, description, for_cake_guests)) in (0_i32..).zip(items) {
        create!(ProgramItem {
            position: position,
            time_label: time_label,
            title: title,
            description: description,
            for_cake_guests: for_cake_guests,
        })
        .await?;
    }

    Ok(())
}
