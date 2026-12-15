export async function up(knex) {
  return knex.schema.createTable('housing_requests', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('location_id').notNullable().references('id').inTable('locations');
    table.integer('max_rent').notNullable();
    table
      .enum('deposit_preference', ['flexible', 'one_month', 'two_months', 'three_months'])
      .defaultTo('flexible');
    table
      .enum('property_type', ['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house'])
      .nullable();
    table.enum('status', ['active', 'fulfilled', 'closed']).notNullable().defaultTo('active');
    table.date('move_in_date').nullable();
    table.text('notes').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('housing_requests');
}
