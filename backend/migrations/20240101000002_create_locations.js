export async function up(knex) {
  return knex.schema.createTable('locations', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('county').notNullable();
    table.string('town').notNullable();
    table.string('estate').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.unique(['county', 'town', 'estate']);
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('locations');
}
