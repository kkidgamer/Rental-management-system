export async function up(knex) {
  return knex.schema.createTable('advertiser_profiles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table
      .enum('advertiser_type', ['landlord', 'agent', 'property_manager'])
      .notNullable();
    table
      .enum('verification_status', ['unverified', 'phone_confirmed', 'identity_checked', 'authorization_checked', 'physically_inspected', 'fully_verified'])
      .notNullable()
      .defaultTo('unverified');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  return knex.schema.dropTableIfExists('advertiser_profiles');
}
