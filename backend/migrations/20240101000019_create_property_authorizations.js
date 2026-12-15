export async function up(knex) {
  return knex.schema.createTable('property_authorizations', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('advertiser_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('property_id').nullable().references('id').inTable('properties').onDelete('CASCADE');
    table.enum('authorization_type', ['ownership', 'agency', 'management']).notNullable();
    table.string('evidence_url').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('property_authorizations');
}
