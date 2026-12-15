export async function up(knex) {
  return knex.schema.createTable('properties', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('advertiser_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('location_id').notNullable().references('id').inTable('locations');
    table.string('title').notNullable();
    table.text('description').notNullable();
    table
      .enum('property_type', ['apartment_block', 'standalone_house', 'gated_community', 'commercial'])
      .notNullable();
    table
      .enum('status', ['draft', 'pending_approval', 'published', 'rejected', 'suspended', 'unavailable', 'expired'])
      .notNullable()
      .defaultTo('draft');
    table.boolean('availability_confirmed').defaultTo(false);
    table.timestamp('availability_confirmed_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('properties');
}
