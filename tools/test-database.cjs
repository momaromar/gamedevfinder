// Executes the actual migration in isolated PostgreSQL (PGlite), never a hosted project.
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function main() {
  const db = new PGlite();
  const accounts = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003'];
  let checks = 0;
  const check = (value, expected, label) => { assert.deepEqual(value, expected, label); checks++; console.log(`PASS ${label}`); };
  const as = async (id, fn) => {
    await db.exec(`set role ${id ? 'authenticated' : 'anon'};`);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id || '']);
    try { return await fn(); } finally { await db.exec('reset role;'); }
  };
  const reject = async (fn, code, label) => {
    await assert.rejects(fn, error => { if (error.code !== code) console.error('Unexpected database error:', error.code, error.message); return error.code === code; }, label); checks++; console.log(`PASS ${label}`);
  };
  const profile = (name, published = true) => ({ display_name: name, bio: '', roles: ['Gameplay programmer'], engines: ['Godot'], location: '', experience: '', availability: '', collaboration: '', seeking_roles: [], made_tag_ids: [], want_tag_ids: ['cozy'], is_published: published });
  const save = (data, contacts = {}, projects = []) => db.query('select public.save_my_profile($1::jsonb, $2::jsonb, $3::jsonb)', [JSON.stringify(data), JSON.stringify(contacts), JSON.stringify(projects)]);
  try {
    await db.exec(`create role anon nologin; create role authenticated nologin;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated, anon;
      grant execute on function auth.uid() to authenticated, anon;`);
    await db.exec(fs.readFileSync(path.join(__dirname, '../supabase/migrations/202612050001_gamedevfinder.sql'), 'utf8'));
    check((await db.query('select count(*)::int as n from public.game_types')).rows[0].n, 150, 'migration runs and inserts only the 150 game types');
    for (const id of accounts) await db.query('insert into auth.users(id) values ($1)', [id]);
    for (let i = 0; i < 3; i++) await as(accounts[i], () => save(profile(`Test Developer ${i + 1}`, i < 2), { email: `test${i + 1}@example.org`, discord: '', portfolio: '' }));
    await as(accounts[0], async () => {
      check((await db.query('select id from profiles order by id')).rows.map(r => r.id), accounts.slice(0, 2), 'unpublished profiles are hidden from unrelated members');
      check((await db.query('select id from profile_contacts')).rows.map(r => r.id), [accounts[0]], 'only own contacts are readable before acceptance');
      check((await db.query('update profiles set bio=$1 where id=$2 returning id', ['tampered', accounts[1]])).rows, [], 'cannot edit another member profile');
      await reject(() => db.query('insert into collaboration_requests(sender_id,recipient_id,pitch,status) values ($1,$2,$3,$4)', [accounts[0], accounts[1], 'Test pitch', 'accepted']), '42501', 'cannot forge an accepted request at creation');
      await reject(() => db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[1], accounts[0], 'Spoof']), '42501', 'cannot impersonate a request sender');
      await reject(() => db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[0], accounts[2], 'Hidden target']), '42501', 'cannot request an unpublished profile');
      await db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[0], accounts[1], 'Build a small game together.']);
      check((await db.query('update collaboration_requests set status=$1 returning id', ['accepted'])).rows, [], 'sender cannot accept their own outgoing request');
      await reject(() => db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[0], accounts[1], 'Duplicate']), '23505', 'duplicate request pairs are prevented');
    });
    await as(accounts[2], async () => {
      check((await db.query('select * from collaboration_requests')).rows, [], 'unrelated user cannot read requests');
      check((await db.query('select id from profile_contacts')).rows.map(r => r.id), [accounts[2]], 'unrelated user cannot read private contacts');
    });
    await as(accounts[1], async () => {
      await reject(() => db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[1], accounts[0], 'Opposite duplicate']), '23505', 'opposite-direction duplicate requests are prevented');
      await reject(() => db.query('update collaboration_requests set sender_id=$1', [accounts[2]]), '42501', 'recipient cannot rewrite request participants');
      check((await db.query("update collaboration_requests set status='accepted' returning status")).rows[0].status, 'accepted', 'recipient can accept a pending request');
      check((await db.query('select id from profile_contacts order by id')).rows.map(r => r.id), accounts.slice(0, 2), 'acceptance reveals both participants contacts');
      check((await db.query("update collaboration_requests set status='declined' returning id")).rows, [], 'accepted decisions cannot be rewritten');
      await save(profile('Test Developer 2', false));
    });
    await as(accounts[0], async () => {
      check((await db.query('select id from profiles where id=$1', [accounts[1]])).rows.length, 1, 'existing collaborator remains readable after unpublishing');
      await reject(() => save({ ...profile('Bad type'), want_tag_ids: ['invented-tag'] }), '23514', 'server rejects tags outside the real catalog');
      await reject(() => save({ ...profile('Bad role'), roles: ['invented-role'] }), '23514', 'server rejects unknown developer roles');
      const project = { id: '10000000-0000-4000-8000-000000000001', title: 'Test Project', description: '', url: '', image_url: '', tag_ids: ['cozy'], position: 0 };
      await save(profile('Test Developer 1'), { email: 'owner@example.org' }, [project]);
      await reject(() => save(profile('Should roll back'), { email: 'changed@example.org' }, [{ ...project, tag_ids: ['invalid'] }]), '23514', 'invalid project fails atomic save');
      check((await db.query('select display_name from profiles where id=$1', [accounts[0]])).rows[0].display_name, 'Test Developer 1', 'failed save rolls back profile changes');
      check((await db.query('select title from portfolio_projects where owner_id=$1', [accounts[0]])).rows[0].title, 'Test Project', 'failed save preserves previous portfolio');
      check((await db.query('select email from profile_contacts where id=$1', [accounts[0]])).rows[0].email, 'owner@example.org', 'failed save preserves previous contacts');
      await db.query('insert into profile_passes(owner_id,target_id) values ($1,$2)', [accounts[0], accounts[1]]);
      await db.query("insert into discovery_preferences(id,roles) values ($1,array['Game designer'])", [accounts[0]]);
    });
    await as(accounts[1], async () => {
      check((await db.query('select * from profile_passes')).rows, [], 'passes are private to their owner');
      check((await db.query('select * from discovery_preferences')).rows, [], 'filter preferences are private to their owner');
    });
    await as(null, async () => {
      await reject(() => db.query('select * from profiles'), '42501', 'anonymous visitors cannot read member profiles');
      await reject(() => db.query('select * from profile_contacts'), '42501', 'anonymous visitors cannot read contacts');
      await reject(() => save(profile('Anonymous')), '42501', 'anonymous visitors cannot call profile save');
    });
    await as(accounts[2], async () => {
      await save(profile('Test Developer 3'), { email: 'third@example.org' });
      await db.query('insert into collaboration_requests(sender_id,recipient_id,pitch) values ($1,$2,$3)', [accounts[2], accounts[0], 'Another project.']);
      await reject(() => db.query("insert into discovery_preferences(id,genre_ids) values ($1,array['pixel-art'])", [accounts[2]]), '23514', 'discovery filters only allow catalog genres');
    });
    await as(accounts[0], async () => {
      check((await db.query("update collaboration_requests set status='declined' where sender_id=$1 returning status", [accounts[2]])).rows[0].status, 'declined', 'recipient can decline a pending request');
      check((await db.query('select id from profile_contacts where id=$1', [accounts[2]])).rows, [], 'declining never reveals the sender contact details');
    });
    await as(accounts[2], async () => {
      check((await db.query('select id from profile_contacts where id=$1', [accounts[0]])).rows, [], 'declined sender cannot read recipient contact details');
    });
    // Auth user deletion must clean up their app data automatically.
    await db.query('delete from auth.users where id=$1', [accounts[1]]);
    check((await db.query('select * from collaboration_requests where sender_id=$1 or recipient_id=$1', [accounts[1]])).rows, [], 'account deletion cascades to collaboration requests');
    console.log(`\n${checks} database checks passed. No hosted database was accessed.`);
  } finally { await db.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
