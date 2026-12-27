use app::models::{AgeGroup, Guest, Invitation, InvitationKind, ProgramItem, SiteSetting};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::civil::date;

async fn invitation(label: &str, kind: InvitationKind, names: &[&str]) -> laravel::Result<(Invitation, Vec<Guest>)> {
    let invitation = create!(Invitation {
        code: Invitation::new_code(),
        label: label,
        kind: kind,
        private_note: "Zia permalosa",
    })
    .await?;

    let mut guests = Vec::new();

    for name in names {
        guests.push(
            create!(Guest {
                invitation_id: invitation.id,
                name: *name,
                age_group: AgeGroup::Adult,
                allergens: Vec::<String>::new(),
            })
            .await?,
        );
    }

    Ok((invitation, guests))
}

#[laravel::test]
async fn a_code_opens_only_its_own_invitation(app: Application) -> laravel::Result<()> {
    let (anna, _) = invitation("Anna e Luca", InvitationKind::Day, &["Anna", "Luca"]).await?;
    invitation("Marta", InvitationKind::Day, &["Marta"]).await?;

    app.get(format!("/api/i/{}", anna.code))
        .await
        .assert_ok()
        .assert_json_path("label", "Anna e Luca")
        .assert_json_count_at("guests", 2)
        .assert_json_missing_path("guests.0.dining_table_id")
        .assert_json_missing_path("private_note")
        .assert_dont_see("Marta")
        .assert_dont_see("permalosa");

    app.get("/api/i/NONESISTE234").await.assert_not_found();
    app.get(format!("/api/i/{}", anna.id)).await.assert_not_found();

    Ok(())
}

#[laravel::test]
async fn each_person_answers_with_their_own_allergens(app: Application) -> laravel::Result<()> {
    let (invite, guests) = invitation("Anna e Luca", InvitationKind::Day, &["Anna", "Luca"]).await?;
    let url = format!("/api/i/{}", invite.code);

    app.put(&url)
        .json(json!({ "guests": [
            { "id": guests[0].id, "attending": true, "allergens": ["glutine", "sesamo"], "allergy_notes": "Celiaca" },
            { "id": guests[1].id, "attending": false, "allergens": ["latte"], "allergy_notes": "x" },
        ]}))
        .await
        .assert_ok()
        .assert_json(json!({ "responded": true, "guests": [
            { "attending": true, "allergens": ["glutine", "sesamo"], "allergy_notes": "Celiaca" },
            { "attending": false, "allergens": [], "allergy_notes": null },
        ]}));

    Ok(())
}

#[laravel::test]
async fn nobody_can_answer_for_another_invitation(app: Application) -> laravel::Result<()> {
    let (anna, _) = invitation("Anna", InvitationKind::Day, &["Anna"]).await?;
    let (_, others) = invitation("Marta", InvitationKind::Day, &["Marta"]).await?;

    app.put(format!("/api/i/{}", anna.code))
        .json(json!({ "guests": [{ "id": others[0].id, "attending": false }] }))
        .await
        .assert_unprocessable();

    assert_eq!(Guest::find_or_fail(others[0].id).await?.attending, None);

    Ok(())
}

#[laravel::test]
async fn unknown_allergens_are_refused(app: Application) -> laravel::Result<()> {
    let (invite, guests) = invitation("Anna", InvitationKind::Day, &["Anna"]).await?;

    app.put(format!("/api/i/{}", invite.code))
        .json(json!({ "guests": [{ "id": guests[0].id, "attending": true, "allergens": ["kryptonite"] }] }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn answers_close_after_the_deadline(app: Application) -> laravel::Result<()> {
    let (invite, guests) = invitation("Anna", InvitationKind::Day, &["Anna"]).await?;
    let today = laravel::now().in_tz("Europe/Rome")?.date();
    let url = format!("/api/i/{}", invite.code);
    let answer = json!({ "guests": [{ "id": guests[0].id, "attending": true }] });

    create!(SiteSetting {
        venue_name: "Villa",
        rsvp_deadline: today
    })
    .await?;
    app.put(&url).json(answer.clone()).await.assert_ok();

    laravel::model::update!(SiteSetting::query() { rsvp_deadline: date(2020, 1, 1) }).await?;
    app.put(&url).json(answer).await.assert_unprocessable();
    app.get(&url).await.assert_json_path("accepts_answers", false);

    Ok(())
}

#[laravel::test]
async fn cake_guests_see_only_their_part_of_the_day(app: Application) -> laravel::Result<()> {
    for (title, for_cake_guests) in [("Cena", false), ("Taglio della torta", true)] {
        create!(ProgramItem {
            position: 0,
            title: title,
            for_cake_guests: for_cake_guests
        })
        .await?;
    }

    let (cake, _) = invitation("Marta", InvitationKind::Cake, &["Marta"]).await?;
    let (day, _) = invitation("Anna", InvitationKind::Day, &["Anna"]).await?;

    app.get(format!("/api/i/{}", cake.code))
        .await
        .assert_json_count_at("site.program", 1)
        .assert_dont_see("Cena");
    app.get(format!("/api/i/{}", day.code))
        .await
        .assert_json_count_at("site.program", 2);

    Ok(())
}

#[test]
fn codes_are_long_and_never_repeat() {
    let codes: std::collections::HashSet<String> = (0..5_000).map(|_| Invitation::new_code()).collect();

    assert_eq!(codes.len(), 5_000);
    assert!(codes.iter().all(|code| code.len() == 12));
}
