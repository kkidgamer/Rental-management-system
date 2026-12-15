export async function up(knex) {
  return knex.schema.createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name').notNullable();
    table.string('phone').notNullable().unique();
    table.string('email').unique().nullable();
    table.string('password_hash').notNullable();
    table
      .enum('status', ['active', 'suspended', 'deleted'])
      .notNullable()
      .defaultTo('active');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('users');
}
