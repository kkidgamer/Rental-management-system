export async function up(knex) {
  return knex.schema.createTable('verification_records', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('subject_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('verifier_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.enum('type', ['phone', 'identity', 'authorization', 'physical']).notNullable();
    table.enum('result', ['passed', 'failed', 'pending']).notNullable().defaultTo('pending');
    table.timestamp('date').defaultTo(knex.fn.now());
    table.text('notes').nullable();
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('verification_records');
}
