export async function up(knex) {
  return knex.schema.createTable('units', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('property_id').notNullable().references('id').inTable('properties').onDelete('CASCADE');
    table
      .enum('unit_type', ['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house'])
      .notNullable();
    table.integer('rent').notNullable();
    table.integer('deposit').notNullable();
    table.integer('bedrooms').notNullable();
    table.integer('bathrooms').notNullable();
    table.boolean('furnished').defaultTo(false);
    table.enum('water_availability', ['constant', 'scheduled', 'borehole', 'none']).defaultTo('none');
    table.enum('electricity', ['grid', 'solar', 'backup_generator', 'none']).defaultTo('none');
    table.enum('security', ['gate_guard', 'cctv', 'electric_fence', 'none']).defaultTo('none');
    table
      .enum('availability', ['available', 'occupied', 'unavailable'])
      .notNullable()
      .defaultTo('available');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('units');
}
