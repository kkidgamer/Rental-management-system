export async function up(knex) {
  return knex.schema.createTable('property_images', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('property_id').notNullable().references('id').inTable('properties').onDelete('CASCADE');
    table.uuid('unit_id').nullable().references('id').inTable('units').onDelete('SET NULL');
    table.string('image_url').notNullable();
    table.integer('sort_order').defaultTo(0);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('property_images');
}
