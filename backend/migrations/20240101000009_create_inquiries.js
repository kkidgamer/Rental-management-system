export async function up(knex) {
  return knex.schema.createTable('inquiries', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('unit_id').notNullable().references('id').inTable('units').onDelete('CASCADE');
    table.text('message').notNullable();
    table.enum('inquiry_type', ['availability', 'viewing', 'interest', 'other']).defaultTo('interest');
    table
      .enum('status', ['pending', 'responded', 'resolved'])
      .notNullable()
      .defaultTo('pending');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('inquiries');
}
