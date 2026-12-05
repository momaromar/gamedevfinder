import { appReducer, isValidState, safeUrl, selectDevelopers } from './AppState';
import { createInitialState, developers } from '../data/seed';
import { CATALOG, CATEGORIES, searchCatalog, TAGS_BY_ID } from '../data/catalog';

test('ships a large, unique catalog and valid fictional sample data', () => {
  expect(CATALOG.length).toBeGreaterThanOrEqual(120);
  expect(new Set(CATALOG.map(tag => tag.id)).size).toBe(CATALOG.length);
  expect(CATEGORIES.every(category => CATALOG.some(tag => tag.category === category.id))).toBe(true);
  expect(developers).toHaveLength(16);
  expect(developers.every(person => [...person.wantTagIds, ...person.madeTagIds, ...person.projects.flatMap(p => p.tagIds)].every(id => TAGS_BY_ID[id]))).toBe(true);
  expect(isValidState(createInitialState())).toBeTruthy();
});

test('catalog supports aliases and category restrictions', () => {
  expect(searchCatalog('rpg').map(tag => tag.id)).toEqual(expect.arrayContaining(['role-playing', 'action-rpg', 'japanese-rpg']));
  expect(searchCatalog('role playing').some(tag => tag.id === 'role-playing')).toBe(true);
  expect(searchCatalog('virtual reality')[0].id).toBe('vr');
  expect(searchCatalog('pixel', 'visual').map(tag => tag.id)).toEqual(['pixel-art']);
  expect(searchCatalog('pixel', 'genre')).toEqual([]);
});

test('filters use OR within a group, AND between groups, and exclude handled profiles', () => {
  const state = createInitialState();
  state.filters = { roles: ['Technical artist', 'Gameplay programmer'], engines: ['Godot'], genreIds: ['Cozy', 'Roguelike'].map(label => label.toLowerCase()) };
  expect(selectDevelopers(state).map(p => p.id)).toEqual(['maya', 'leo', 'theo']);
  state.passes = ['leo'];
  expect(selectDevelopers(state).map(p => p.id)).toEqual(['maya', 'theo']);
  state.filters = { roles: [], engines: [], genreIds: [] };
  expect(selectDevelopers(state).some(person => ['amara', 'jin', 'priya', 'leo'].includes(person.id))).toBe(false);
});

test('outbound requests cannot be duplicated or sent to an existing incoming connection', () => {
  const state = createInitialState();
  const action = { type: 'SEND', recipient: 'maya', pitch: ' A small game together. ', id: 'new', createdAt: '2026-12-05T12:00:00Z' };
  const sent = appReducer(state, action);
  expect(sent.requests).toHaveLength(4);
  expect(sent.requests[0].pitch).toBe('A small game together.');
  expect(appReducer(sent, action)).toBe(sent);
  expect(appReducer(state, { ...action, recipient: 'amara' })).toBe(state);
  expect(appReducer(state, { ...action, pitch: '   ' })).toBe(state);
  expect(appReducer(state, { ...action, pitch: 'x'.repeat(501) })).toBe(state);
});

test('only pending incoming requests can be accepted or declined', () => {
  const state = createInitialState();
  expect(appReducer(state, { type: 'RESPOND', id: 'connection-priya', status: 'declined' }).requests).toEqual(state.requests);
  const accepted = appReducer(state, { type: 'RESPOND', id: 'incoming-amara', status: 'accepted' });
  expect(accepted.requests[0].status).toBe('accepted');
  expect(appReducer(accepted, { type: 'RESPOND', id: 'incoming-amara', status: 'declined' }).requests[0].status).toBe('accepted');
});

test('rejects incomplete or inconsistent saves and unsafe external URLs', () => {
  expect(isValidState({ version: 1 })).toBe(false);
  const malformed = createInitialState();
  malformed.profile.projects = [{ id: 'broken' }];
  expect(isValidState(malformed)).toBe(false);
  const duplicate = createInitialState();
  duplicate.requests.push({ ...duplicate.requests[0], id: 'duplicate' });
  expect(isValidState(duplicate)).toBe(false);
  expect(safeUrl('javascript:alert(1)')).toBe('');
  expect(safeUrl('https://example.com/game')).toBe('https://example.com/game');
});

test('reset restores data without mutating seed records', () => {
  const state = createInitialState();
  state.profile.name = 'Changed'; state.profile.projects = []; state.passes = ['maya'];
  const reset = appReducer(state, { type: 'RESET' });
  expect(reset).toEqual(createInitialState());
  expect(reset.profile.name).toBe('Alex Morgan');
  expect(reset.profile.projects).toHaveLength(1);
});
