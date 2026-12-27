use app::models::{ProgramItem, SiteSetting, program};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn titles() -> laravel::Result<Vec<String>> {
    Ok(program().await?.into_iter().map(|item| item.title).collect())
}

#[laravel::test]
async fn an_untouched_first_draft_is_replaced_and_edits_are_kept(app: Application) -> laravel::Result<()> {
    create!(SiteSetting { venue_name: "Villa" }).await?;

    let draft = [
        "Cerimonia",
        "Aperitivo a bordo piscina",
        "Il tramonto",
        "Cena",
        "Taglio della torta",
        "Si balla",
    ];
    for (position, title) in (0_i32..).zip(draft) {
        create!(ProgramItem {
            position: position,
            title: title,
            description: "Con l'isola del sushi. E altro.",
            for_cake_guests: false,
        })
        .await?;
    }

    app::seeders::database().await?;
    assert_eq!(titles().await?[0], "Benvenuti in villa");

    laravel::model::update!(ProgramItem::query().filter(ProgramItem::position.eq(0)) { title: "Nostro" }).await?;
    app::seeders::database().await?;
    assert_eq!(titles().await?[0], "Nostro");
    assert_eq!(titles().await?.len(), 6);

    let _ = app;
    Ok(())
}
