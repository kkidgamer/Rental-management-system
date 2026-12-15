export async function up(knex) {
  return knex.schema.alterTable('users', (table) => {
    table.text('roles').nullable();
  });
}

export async function down(knex) {
  return knex.schema.alterTable('users', (table) => {
    table.dropColumn('roles');
  });
}
