import { createRepository, emptyProfile, profileFromRow, safeUrl } from './repository';
import { configurationError } from './supabase';
import { CATALOG, searchCatalog } from '../data/catalog';
import { selectDevelopers } from '../state/AppState';
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

test('configuration rejects privileged credentials', () => {
  expect(configurationError('', '')).toMatch(/Add your Supabase/);
  expect(configurationError('https://project.supabase.co', 'sb_secret_unsafe')).toMatch(/never a Supabase secret/);
  const service = 'eyJ.' + btoa(JSON.stringify({ role: 'service_role' })) + '.signature';
  expect(configurationError('https://project.supabase.co', service)).toMatch(/Only the legacy anon/);
  expect(configurationError('https://project.supabase.co', 'sb_publishable_public')).toBe('');
});

test('new accounts contain only their own supplied name and no seeded projects or contacts', () => {
  const profile = emptyProfile({ id: 'id', user_metadata: { display_name: 'My Name' } });
  expect(profile.name).toBe('My Name');
  expect(profile.projects).toEqual([]);
  expect(profile.contacts).toEqual({ email: '', discord: '', portfolio: '' });
  expect(profile.isPublished).toBe(false);
});

test('row mapping never invents missing contacts and maps actual project artwork', () => {
  const row = { id: 'id', display_name: 'Name', bio: '', roles: [], engines: [], location: '', experience: '', availability: '', collaboration: '', seeking_roles: [], made_tag_ids: [], want_tag_ids: ['cozy'], is_published: true };
  const projects = [{ id: 'game', owner_id: 'id', title: 'Game', description: '', url: '', image_url: 'https://images.example.org/game.jpg', tag_ids: ['cozy'], position: 0 }];
  expect(profileFromRow(row, projects)).toMatchObject({ contacts: null, projects: [expect.objectContaining({ imageUrl: projects[0].image_url })] });
});

test('profile saves use the atomic RPC and never take an owner ID from user input', async () => {
  const client = { rpc: jest.fn().mockResolvedValue({ data: null, error: null }) };
  const profile = emptyProfile({ id: 'untrusted-id' }); profile.name = ' Name ';
  await createRepository(client).saveProfile(profile);
  expect(client.rpc).toHaveBeenCalledWith('save_my_profile', expect.objectContaining({ p_profile: expect.objectContaining({ display_name: 'Name' }), p_contacts: profile.contacts, p_projects: [] }));
  expect(client.rpc.mock.calls[0][1].p_profile).not.toHaveProperty('id');
});

test('server failures are propagated instead of reporting successful writes', async () => {
  const client = { rpc: jest.fn().mockResolvedValue({ error: { message: 'Database unavailable' } }) };
  await expect(createRepository(client).saveProfile(emptyProfile({ id: 'id' }))).rejects.toMatchObject({ message: 'Database unavailable' });
});

test('filtering combines groups and excludes unpublished, handled and own profiles', () => {
  const people = ['self', 'one', 'two', 'three', 'four'].map(id => ({ ...emptyProfile({ id }), roles: ['Game designer'], engines: ['Godot'], wantTagIds: ['cozy'], isPublished: true }));
  people[4].isPublished = false;
  const state = { profile: people[0], developers: people, passes: ['two'], requests: [{ sender: 'three', recipient: 'self' }], filters: { roles: ['Game designer', 'Writer'], engines: ['Godot'], genreIds: ['cozy'] } };
  expect(selectDevelopers(state).map(p => p.id)).toEqual(['one']);
  state.filters.engines = ['Unity']; expect(selectDevelopers(state)).toEqual([]);
});

test('keeps the real predefined game catalog and prevents unsafe project links', () => {
  expect(CATALOG).toHaveLength(150);
  expect(new Set(CATALOG.map(tag => tag.id)).size).toBe(150);
  expect(searchCatalog('rpg').map(tag => tag.id)).toContain('role-playing');
  expect(safeUrl('javascript:alert(1)')).toBe('');
  expect(safeUrl('http://images.example.org/pic.png', true)).toBe('');
  expect(safeUrl('https://images.example.org/pic.png', true)).toBe('https://images.example.org/pic.png');
});
