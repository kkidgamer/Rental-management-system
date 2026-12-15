export async function up(knex) {
  return knex.schema.createTable('reports', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('property_id').notNullable().references('id').inTable('properties').onDelete('CASCADE');
    table
      .enum('reason', ['fake_listing', 'misleading_info', 'fraud_attempt', 'duplicate', 'other'])
      .notNullable();
    table.text('description').notNullable();
    table
      .enum('status', ['open', 'reviewed', 'resolved', 'dismissed'])
      .notNullable()
      .defaultTo('open');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('reports');
}
