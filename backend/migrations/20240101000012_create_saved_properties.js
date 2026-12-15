export async function up(knex) {
  return knex.schema.createTable('saved_properties', (table) => {
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('property_id').notNullable().references('id').inTable('properties').onDelete('CASCADE');
    table.primary(['user_id', 'property_id']);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('saved_properties');
}
