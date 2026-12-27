use app::models::{AgeGroup, DiningTable, Guest, Invitation, InvitationKind, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn couple() -> laravel::Result<User> {
    create!(User {
        name: "Tiziana",
        email: "tiziana@example.com",
        password: "una-password-lunga"
    })
    .await
}

async fn guest(name: &str, kind: InvitationKind, attending: Option<bool>) -> laravel::Result<Guest> {
    let invitation = create!(Invitation {
        code: Invitation::new_code(),
        label: name,
        kind: kind
    })
    .await?;

    create!(Guest {
        invitation_id: invitation.id,
        name: name,
        age_group: AgeGroup::Adult,
        attending: attending,
        allergens: vec!["glutine".to_owned()],
        allergy_notes: "=HYPERLINK(\"x\")",
    })
    .await
}

#[laravel::test]
async fn the_panel_is_closed_to_guests(app: Application) {
    for path in ["invitations", "tables", "settings", "guests.csv"] {
        app.get(format!("/api/admin/{path}")).await.assert_unauthorized();
    }

    app.put("/api/admin/seating")
        .json(json!({ "guest_ids": [1] }))
        .await
        .assert_unauthorized();
    app.post("/api/admin/invitations")
        .json(json!({}))
        .await
        .assert_unauthorized();
}

#[laravel::test]
async fn a_session_cookie_opens_the_panel(app: Application) -> laravel::Result<()> {
    couple().await?;

    app.post("/api/session")
        .json(json!({ "email": "tiziana@example.com", "password": "sbagliata" }))
        .await
        .assert_unprocessable();

    let login = app
        .post("/api/session")
        .json(json!({ "email": "Tiziana@example.com", "password": "una-password-lunga" }))
        .await;

    login.assert_ok().assert_json_missing_path("password");
    app.get("/api/admin/invitations")
        .with_cookies_from(&login)
        .await
        .assert_ok();

    Ok(())
}

#[laravel::test]
async fn editing_an_invitation_keeps_people_and_their_seat(app: Application) -> laravel::Result<()> {
    let user = couple().await?;
    let table = create!(DiningTable {
        name: "Zafferano",
        seats: 8
    })
    .await?;

    let created = app
        .post("/api/admin/invitations")
        .acting_as(&user)
        .json(json!({ "label": "Anna e Luca", "kind": "day", "guests": [
            { "name": "Anna", "age_group": "adult" }, { "name": "Luca", "age_group": "adult" },
        ]}))
        .await;
    created.assert_created().assert_json_count_at("guests", 2);

    let invitation = Invitation::query().first_or_fail().await?;
    let anna = Guest::query().filter(Guest::name.eq("Anna")).first_or_fail().await?;

    app.put("/api/admin/seating")
        .acting_as(&user)
        .json(json!({ "guest_ids": [anna.id], "table_id": table.id }))
        .await
        .assert_no_content();

    app.put(format!("/api/admin/invitations/{}", invitation.id))
        .acting_as(&user)
        .json(json!({ "label": "Anna", "kind": "day", "guests": [
            { "id": anna.id, "name": "Anna Rossi", "age_group": "adult", "attending": true },
        ]}))
        .await
        .assert_ok()
        .assert_json(json!({ "code": invitation.code, "guests": [
            { "id": anna.id, "name": "Anna Rossi", "dining_table_id": table.id },
        ]}))
        .assert_json_count_at("guests", 1);

    Ok(())
}

#[laravel::test]
async fn a_table_never_takes_more_people_than_its_seats(app: Application) -> laravel::Result<()> {
    let user = couple().await?;
    let table = create!(DiningTable {
        name: "Paprika",
        seats: 2
    })
    .await?;
    let mut ids = Vec::new();

    for name in ["A", "B", "C"] {
        ids.push(guest(name, InvitationKind::Day, None).await?.id);
    }

    app.put("/api/admin/seating")
        .acting_as(&user)
        .json(json!({ "guest_ids": ids, "table_id": table.id }))
        .await
        .assert_unprocessable();
    app.put("/api/admin/seating")
        .acting_as(&user)
        .json(json!({ "guest_ids": &ids[..2], "table_id": table.id }))
        .await
        .assert_no_content();
    // Seating the same people again takes no extra places...
    app.put("/api/admin/seating")
        .acting_as(&user)
        .json(json!({ "guest_ids": &ids[..2], "table_id": table.id }))
        .await
        .assert_no_content();
    app.put(format!("/api/admin/tables/{}", table.id))
        .acting_as(&user)
        .json(json!({ "name": "Paprika", "seats": 1 }))
        .await
        .assert_unprocessable();

    // Removing the table sends everyone back to the list, not away...
    app.delete(format!("/api/admin/tables/{}", table.id))
        .acting_as(&user)
        .await
        .assert_no_content();
    assert_eq!(Guest::find_or_fail(ids[0]).await?.dining_table_id, None);

    Ok(())
}

#[laravel::test]
async fn only_dinner_guests_get_a_seat_and_a_no_frees_it(app: Application) -> laravel::Result<()> {
    let user = couple().await?;
    let table = create!(DiningTable {
        name: "Curcuma",
        seats: 8
    })
    .await?;
    let cake = guest("Torta", InvitationKind::Cake, Some(true)).await?;
    let away = guest("Assente", InvitationKind::Day, Some(false)).await?;
    let coming = guest("Presente", InvitationKind::Day, Some(true)).await?;

    for refused in [&cake, &away] {
        app.put("/api/admin/seating")
            .acting_as(&user)
            .json(json!({ "guest_ids": [refused.id], "table_id": table.id }))
            .await
            .assert_unprocessable();
    }

    app.put("/api/admin/seating")
        .acting_as(&user)
        .json(json!({ "guest_ids": [coming.id], "table_id": table.id }))
        .await
        .assert_no_content();

    let invitation = Invitation::find_or_fail(coming.invitation_id).await?;
    app.put(format!("/api/i/{}", invitation.code))
        .json(json!({ "guests": [{ "id": coming.id, "attending": false }] }))
        .await
        .assert_ok();

    assert_eq!(coming.fresh().await?.and_then(|guest| guest.dining_table_id), None);

    Ok(())
}

#[laravel::test]
async fn the_export_disarms_formulas(app: Application) -> laravel::Result<()> {
    let user = couple().await?;
    guest("Anna", InvitationKind::Day, Some(true)).await?;

    app.get("/api/admin/guests.csv")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_see_html("\"Glutine\"")
        .assert_see_html("\"'=HYPERLINK(\"\"x\"\")\"");

    Ok(())
}

#[laravel::test]
async fn a_list_of_names_becomes_invitations(app: Application) -> laravel::Result<()> {
    let user = couple().await?;

    app.post("/api/admin/invitations/import")
        .acting_as(&user)
        .json(json!({ "invitations": [
            { "label": "Anna e Luca", "kind": "day", "private_note": "Amici", "guests": [
                { "name": "Anna Rossi", "age_group": "adult", "allergens": ["glutine"] },
                { "name": "Luca Bianchi", "age_group": "child", "allergy_notes": "Vegetariano" },
            ]},
            { "label": "Marta", "kind": "cake", "guests": [{ "name": "Marta Verdi", "age_group": "adult" }] },
        ]}))
        .await
        .assert_created();

    assert_eq!(Guest::query().count().await?, 3);
    let anna = Guest::query()
        .filter(Guest::name.eq("Anna Rossi"))
        .first_or_fail()
        .await?;
    assert_eq!(anna.allergens.to_vec(), ["glutine"]);
    let codes = Invitation::query().pluck(Invitation::code).await?;
    assert_ne!(codes[0], codes[1]);

    Ok(())
}

#[laravel::test]
async fn the_program_is_saved_in_order(app: Application) -> laravel::Result<()> {
    let user = couple().await?;

    app.put("/api/admin/settings")
        .acting_as(&user)
        .json(json!({
            "venue_name": "Villa Dolceacqua", "venue_address": null, "contact": null,
            "rsvp_deadline": "2027-08-01", "program_is_public": false,
            "program": [
                { "time_label": "16:30", "title": "Cerimonia", "description": null, "for_cake_guests": false },
                { "time_label": null, "title": "Torta", "description": null, "for_cake_guests": true },
            ],
        }))
        .await
        .assert_ok()
        .assert_json(
            json!({ "rsvp_deadline": "2027-08-01", "program": [{ "title": "Cerimonia" }, { "title": "Torta" }] }),
        );

    // Hidden from the public home, so it isn't sent there at all...
    app.get("/api/site").await.assert_json_count_at("program", 0);

    Ok(())
}

#[laravel::test]
async fn merging_moves_everyone_under_the_first_code(app: Application) -> laravel::Result<()> {
    let user = couple().await?;
    let ivo = guest("Ivo", InvitationKind::Day, Some(true)).await?;
    let lorella = guest("Lorella", InvitationKind::Day, None).await?;
    let cake = guest("Torta", InvitationKind::Cake, None).await?;
    let first = Invitation::find_or_fail(ivo.invitation_id).await?;

    app.post("/api/admin/invitations/merge")
        .acting_as(&user)
        .json(json!({ "ids": [ivo.invitation_id, cake.invitation_id], "label": "X" }))
        .await
        .assert_unprocessable();

    app.post("/api/admin/invitations/merge")
        .acting_as(&user)
        .json(json!({ "ids": [ivo.invitation_id, lorella.invitation_id], "label": "Ivo e Lorella" }))
        .await
        .assert_ok()
        .assert_json(json!({ "code": first.code, "label": "Ivo e Lorella", "responded_at": null }))
        .assert_json_count_at("guests", 2);

    assert_eq!(Invitation::query().count().await?, 2);

    // Deleting an invitation takes its guests with it...
    app.delete(format!("/api/admin/invitations/{}", first.id))
        .acting_as(&user)
        .await
        .assert_no_content();
    assert_eq!(Guest::query().count().await?, 1);

    Ok(())
}
