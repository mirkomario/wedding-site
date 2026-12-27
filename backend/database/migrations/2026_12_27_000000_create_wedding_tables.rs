use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("dining_tables", |table| {
            table.id();
            table.string("name");
            table.integer("seats");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("invitations", |table| {
            table.id();
            table.string("code").unique();
            table.string("label");
            table.string("kind").default("day");
            table.text("private_note").nullable();
            table.timestamp("responded_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("guests", |table| {
            table.id();
            table
                .foreign_id("invitation_id")
                .index()
                .constrained()
                .cascade_on_delete();
            table
                .foreign_id("dining_table_id")
                .nullable()
                .index()
                .references("dining_tables")
                .null_on_delete();
            table.string("name");
            table.string("age_group").default("adult");
            table.boolean("attending").nullable();
            table.json("allergens");
            table.text("allergy_notes").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("program_items", |table| {
            table.id();
            table.integer("position");
            table.string("time_label").nullable();
            table.string("title");
            table.text("description").nullable();
            table.boolean("for_cake_guests").default(false);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("site_settings", |table| {
            table.id();
            table.string("venue_name");
            table.string("venue_address").nullable();
            table.date("rsvp_deadline").nullable();
            table.string("contact").nullable();
            table.boolean("program_is_public").default(true);
            table.timestamps();
        })
        .await
}
