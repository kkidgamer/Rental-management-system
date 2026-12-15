export async function up(knex) {
  return knex.schema.createTable('property_amenities', (table) => {
    table.uuid('property_id').notNullable().references('id').inTable('properties').onDelete('CASCADE');
    table.uuid('amenity_id').notNullable().references('id').inTable('amenities').onDelete('CASCADE');
    table.primary(['property_id', 'amenity_id']);
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('property_amenities');
}
