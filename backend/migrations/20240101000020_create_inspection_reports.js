export async function up(knex) {
  return knex.schema.createTable('inspection_reports', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('verification_record_id').notNullable().references('id').inTable('verification_records').onDelete('CASCADE');
    table.uuid('verifier_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.enum('result', ['passed', 'failed']).notNullable();
    table.text('notes').notNullable();
    table.json('photo_urls').defaultTo([]);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('inspection_reports');
}
