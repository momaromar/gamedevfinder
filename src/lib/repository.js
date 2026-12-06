import { TAGS_BY_ID } from '../data/catalog';

export const emptyFilters = () => ({ roles: [], engines: [], genreIds: [] });
export const emptyProfile = user => ({
  id: user.id, name: user.user_metadata?.display_name || '', bio: '', roles: [], engines: [],
  location: '', experience: '', availability: '', collaboration: '', seekingRoles: [],
  madeTagIds: [], wantTagIds: [], projects: [], isPublished: false, exists: false,
  contacts: { email: '', discord: '', portfolio: '' },
});

export function safeUrl(value, image = false) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return (image ? url.protocol === 'https:' : ['https:', 'http:'].includes(url.protocol)) ? url.href : '';
  } catch { return ''; }
}

export function profileFromRow(row, projects = [], contact = null) {
  return {
    id: row.id, name: row.display_name, bio: row.bio, roles: row.roles, engines: row.engines,
    location: row.location, experience: row.experience, availability: row.availability,
    collaboration: row.collaboration, seekingRoles: row.seeking_roles,
    madeTagIds: row.made_tag_ids.filter(id => TAGS_BY_ID[id]), wantTagIds: row.want_tag_ids.filter(id => TAGS_BY_ID[id]),
    isPublished: row.is_published, exists: true,
    projects: projects.filter(project => project.owner_id === row.id).sort((a, b) => a.position - b.position).map(project => ({
      id: project.id, title: project.title, description: project.description,
      url: project.url, imageUrl: project.image_url, tagIds: project.tag_ids,
    })),
    contacts: contact ? { email: contact.email, discord: contact.discord, portfolio: contact.portfolio } : null,
  };
}

function unwrap(result) { if (result.error) throw result.error; return result.data; }

// Explicit pagination avoids Supabase's default row limit silently hiding people.
async function readAll(client, table, configure = query => query) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const data = unwrap(await configure(client.from(table).select('*')).order('id').range(from, from + 499));
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export function createRepository(client) {
  return {
    async load(user) {
      const [profiles, projects, contacts, requests, passes, preferences] = await Promise.all([
        readAll(client, 'profiles'), readAll(client, 'portfolio_projects'), readAll(client, 'profile_contacts'),
        readAll(client, 'collaboration_requests'),
        readAll(client, 'profile_passes', query => query.eq('owner_id', user.id)),
        client.from('discovery_preferences').select('*').eq('id', user.id).maybeSingle().then(unwrap),
      ]);
      const people = profiles.map(row => profileFromRow(row, projects, contacts.find(contact => contact.id === row.id)));
      const profile = people.find(person => person.id === user.id) || emptyProfile(user);
      profile.contacts = profile.contacts || { email: '', discord: '', portfolio: '' };
      return {
        profile, developers: people.filter(person => person.id !== user.id),
        requests: requests.map(request => ({ id: request.id, sender: request.sender_id, recipient: request.recipient_id, pitch: request.pitch, status: request.status, createdAt: request.created_at })),
        passes: passes.map(pass => pass.target_id),
        filters: preferences ? { roles: preferences.roles, engines: preferences.engines, genreIds: preferences.genre_ids } : emptyFilters(),
      };
    },
    async saveProfile(profile) {
      unwrap(await client.rpc('save_my_profile', {
        p_profile: {
          display_name: profile.name.trim(), bio: profile.bio, roles: profile.roles, engines: profile.engines,
          location: profile.location, experience: profile.experience, availability: profile.availability,
          collaboration: profile.collaboration, seeking_roles: profile.seekingRoles,
          made_tag_ids: profile.madeTagIds, want_tag_ids: profile.wantTagIds, is_published: profile.isPublished,
        },
        p_contacts: profile.contacts,
        p_projects: profile.projects.map((project, position) => ({
          id: project.id, title: project.title.trim(), description: project.description,
          url: project.url.trim(), image_url: (project.imageUrl || '').trim(), tag_ids: project.tagIds, position,
        })),
      }));
    },
    async pass(owner, target) { unwrap(await client.from('profile_passes').upsert({ owner_id: owner, target_id: target }, { onConflict: 'owner_id,target_id' })); },
    async revisit(owner) { unwrap(await client.from('profile_passes').delete().eq('owner_id', owner)); },
    async saveFilters(owner, filters) { unwrap(await client.from('discovery_preferences').upsert({ id: owner, roles: filters.roles, engines: filters.engines, genre_ids: filters.genreIds })); },
    async send(sender, recipient, pitch) { unwrap(await client.from('collaboration_requests').insert({ sender_id: sender, recipient_id: recipient, pitch: pitch.trim() })); },
    async respond(id, status) {
      const rows = unwrap(await client.from('collaboration_requests').update({ status }).eq('id', id).eq('status', 'pending').select('id'));
      if (!rows.length) throw new Error('This request has already changed. Refresh to see its current status.');
    },
  };
}
