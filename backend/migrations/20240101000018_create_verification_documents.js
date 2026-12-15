export async function up(knex) {
  return knex.schema.createTable('verification_documents', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('subject_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.enum('document_type', ['national_id', 'passport', 'alien_id']).notNullable();
    table.string('document_number').notNullable();
    table.string('file_path').notNullable();
    table.boolean('access_restricted').defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('verification_documents');
}
