export async function up(knex) {
  return knex.raw('SELECT 1');
}

export async function down(knex) {
  return knex.raw('SELECT 1');
}
