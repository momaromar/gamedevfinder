import React from 'react';
import { act, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Application } from './App';
import { AppProvider } from './state/AppState';
import { createRepository, emptyFilters, emptyProfile } from './lib/repository';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));
jest.mock('./lib/repository', () => ({ ...jest.requireActual('./lib/repository'), createRepository: jest.fn() }));

const account = { id: '00000000-0000-4000-8000-000000000001', user_metadata: { display_name: 'Account Owner' } };
const otherId = '00000000-0000-4000-8000-000000000002';
const incomingId = '00000000-0000-4000-8000-000000000003';
const clone = value => JSON.parse(JSON.stringify(value));
function workspace() {
  const person = (id, name) => ({ ...emptyProfile({ id }), name, exists: true, isPublished: true, roles: ['Game designer'], wantTagIds: ['cozy'], contacts: null });
  return {
    profile: { ...emptyProfile(account), exists: true, isPublished: true, roles: ['Gameplay programmer'], wantTagIds: ['cozy'] },
    developers: [person(otherId, 'Developer One'), person(incomingId, 'Developer Two')],
    requests: [{ id: 'request-1', sender: incomingId, recipient: account.id, pitch: 'A test collaboration pitch.', status: 'pending' }],
    filters: emptyFilters(), passes: [],
  };
}

function harness({ signedIn = true, initial = workspace() } = {}) {
  let data = clone(initial); let listener;
  const session = signedIn ? { user: account } : null;
  const client = { auth: {
    getSession: jest.fn().mockResolvedValue({ data: { session } }),
    onAuthStateChange: jest.fn(callback => { listener = callback; return { data: { subscription: { unsubscribe: jest.fn() } } }; }),
    signInWithPassword: jest.fn().mockResolvedValue({ data: {}, error: null }),
    signUp: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    resetPasswordForEmail: jest.fn().mockResolvedValue({ error: null }),
    updateUser: jest.fn().mockResolvedValue({ error: null }),
    resend: jest.fn().mockResolvedValue({ error: null }),
    signOut: jest.fn(async () => { listener('SIGNED_OUT', null); return { error: null }; }),
  } };
  const repo = {
    load: jest.fn(async () => clone(data)),
    saveProfile: jest.fn(async profile => { data.profile = { ...clone(profile), exists: true }; }),
    saveFilters: jest.fn(async (id, filters) => { data.filters = clone(filters); }),
    pass: jest.fn(async (id, target) => { data.passes.push(target); }),
    revisit: jest.fn(async () => { data.passes = []; }),
    send: jest.fn(async (sender, recipient, pitch) => { data.requests.push({ id: 'request-2', sender, recipient, pitch, status: 'pending' }); }),
    respond: jest.fn(async (id, status) => {
      data.requests.find(request => request.id === id).status = status;
      if (status === 'accepted') data.developers.find(person => person.id === incomingId).contacts = { email: 'test-contact@example.org', discord: '', portfolio: '' };
    }),
  };
  createRepository.mockReturnValue(repo);
  return { client, repo, mount: () => render(<AppProvider client={client} configuration=""><Application /></AppProvider>), emit: (event, value) => act(() => listener(event, value)), data: () => data };
}

const navigate = name => userEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name }));
beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); window.history.replaceState({}, '', '/'); });

test('missing configuration renders instructions without fake developers', () => {
  render(<AppProvider client={null} configuration="Configure Supabase first."><Application /></AppProvider>);
  expect(screen.getByRole('heading', { name: 'Connect GameDevFinder' })).toBeInTheDocument();
  expect(screen.queryByRole('article')).not.toBeInTheDocument();
});

test('email registration requests confirmation and supports resending', async () => {
  const test = harness({ signedIn: false }); test.mount();
  await screen.findByRole('button', { name: 'Sign in' });
  userEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'New Member' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.org' } });
  fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'secure-password' } });
  userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByText(/Check your email to confirm/);
  expect(test.client.auth.signUp).toHaveBeenCalledWith(expect.objectContaining({ email: 'new@example.org', options: { data: { display_name: 'New Member' }, emailRedirectTo: 'http://localhost/' } }));
  userEvent.click(screen.getByRole('button', { name: 'Resend confirmation email' }));
  await waitFor(() => expect(test.client.auth.resend).toHaveBeenCalled());
});

test('login errors are visible and forgotten passwords use the recovery redirect', async () => {
  const test = harness({ signedIn: false });
  test.client.auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
  test.mount(); await screen.findByRole('button', { name: 'Sign in' });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'member@example.org' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
  userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials');
  userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
  userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
  await screen.findByText(/a password reset link is on its way/);
  expect(test.client.auth.resetPasswordForEmail).toHaveBeenCalledWith('member@example.org', { redirectTo: 'http://localhost/?mode=recovery' });
});

test('password recovery survives a reload and submits a new password', async () => {
  window.history.replaceState({}, '', '/?mode=recovery');
  const test = harness(); test.mount();
  await screen.findByRole('heading', { name: 'Choose a new password' });
  fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'a-new-password' } });
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'a-new-password' } });
  userEvent.click(screen.getByRole('button', { name: 'Update password' }));
  await waitFor(() => expect(test.client.auth.updateUser).toHaveBeenCalledWith({ password: 'a-new-password' }));
  await waitFor(() => expect(window.location.search).toBe(''));
});

test('first-time members get a blank profile and database failures never become fake content', async () => {
  const initial = workspace(); initial.profile = emptyProfile(account); initial.developers = []; initial.requests = [];
  const test = harness({ initial }); test.repo.load.mockRejectedValueOnce({ code: '42P01' }); test.mount();
  expect(await screen.findByRole('heading', { name: 'Couldn’t load your workspace.' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Name', { exact: true })).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByLabelText('Name', { exact: true })).toHaveValue('Account Owner');
  expect(screen.getByText('No games yet? You’re still in the right place.')).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: /Show my profile/ })).not.toBeChecked();
});

test('failed requests stay visible and do not advance the deck; successful requests remain pending', async () => {
  const test = harness(); test.repo.send.mockRejectedValueOnce(new Error('Network request failed')); test.mount();
  await screen.findByRole('heading', { name: 'Developer One' });
  userEvent.click(screen.getByRole('button', { name: 'Let’s collaborate' }));
  fireEvent.change(screen.getByLabelText('Your collaboration pitch'), { target: { value: 'A real collaboration pitch.' } });
  userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  const dialog = screen.getByRole('dialog');
  await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('Could not reach Supabase'));
  expect(screen.getByRole('heading', { name: 'Developer One' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  navigate(/Requests/); userEvent.click(screen.getByRole('tab', { name: /Sent/ }));
  expect(screen.getByText('A real collaboration pitch.')).toBeInTheDocument();
  expect(screen.getByText('Awaiting a response')).toBeInTheDocument();
  expect(test.repo.send).toHaveBeenCalledWith(account.id, otherId, 'A real collaboration pitch.');
});

test('contacts are absent until an incoming request is accepted', async () => {
  const test = harness(); test.mount(); await screen.findByRole('heading', { name: 'Developer One' });
  navigate(/Requests/);
  expect(screen.queryByText('test-contact@example.org')).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Accept request' }));
  expect(await screen.findByRole('link', { name: 'test-contact@example.org' })).toBeInTheDocument();
  expect(test.repo.respond).toHaveBeenCalledWith('request-1', 'accepted');
});

test('cancelling a pitch keeps the card and sends nothing', async () => {
  const test = harness(); test.mount(); await screen.findByRole('heading', { name: 'Developer One' });
  const collaborate = screen.getByRole('button', { name: 'Let’s collaborate' });
  userEvent.click(collaborate);
  const pitch = screen.getByRole('textbox', { name: 'Your collaboration pitch' });
  expect(pitch).toHaveFocus();
  fireEvent.change(pitch, { target: { value: 'An unsent idea.' } });
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(test.repo.send).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Developer One' })).toBeInTheDocument();
  expect(collaborate).toHaveFocus();
});

test('declining keeps contacts private', async () => {
  const test = harness(); test.mount(); await screen.findByRole('heading', { name: 'Developer One' }); navigate(/Requests/);
  userEvent.click(screen.getByRole('button', { name: 'Decline' }));
  expect(await screen.findByText('Declined')).toBeInTheDocument();
  expect(screen.queryByText('test-contact@example.org')).not.toBeInTheDocument();
});

test('profile and real portfolio edits save remotely; tags remain independent', async () => {
  const test = harness(); const view = test.mount(); await screen.findByRole('heading', { name: 'Developer One' }); navigate('My Profile');
  fireEvent.change(screen.getByLabelText('Name', { exact: true }), { target: { value: 'Edited Member' } });
  userEvent.click(screen.getByRole('button', { name: 'Edit past game types' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search game types' }), { target: { value: 'rpg' } });
  userEvent.click(screen.getByRole('checkbox', { name: 'Role-playing' }));
  userEvent.click(screen.getByRole('button', { name: /Apply selections/ }));
  userEvent.click(screen.getByRole('button', { name: 'Add project' }));
  fireEvent.change(screen.getByLabelText('Project title'), { target: { value: 'My Project' } });
  fireEvent.change(screen.getByLabelText(/Artwork URL/), { target: { value: 'https://images.example.org/game.png' } });
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));
  expect(test.repo.saveProfile).not.toHaveBeenCalled();
  userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  await waitFor(() => expect(test.repo.saveProfile).toHaveBeenCalled());
  expect(test.data().profile).toMatchObject({ name: 'Edited Member', madeTagIds: ['role-playing'], wantTagIds: ['cozy'], projects: [expect.objectContaining({ title: 'My Project', imageUrl: 'https://images.example.org/game.png' })] });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save profile' })).not.toBeDisabled());
  view.unmount(); test.mount();
  await screen.findByRole('heading', { name: 'Developer One' }); navigate('My Profile');
  expect(screen.getByLabelText('Name', { exact: true })).toHaveValue('Edited Member');
  expect(screen.getByRole('heading', { name: 'My Project' })).toBeInTheDocument();
}, 15000);

test('passes and filters persist to the current account and sign-out removes member UI', async () => {
  localStorage.setItem('gamedevfinder:v1', JSON.stringify({ profile: { name: 'Old Demo' } }));
  const test = harness(); test.mount(); await screen.findByRole('heading', { name: 'Developer One' });
  expect(localStorage.getItem('gamedevfinder:v1')).toBeNull();
  userEvent.click(screen.getByRole('button', { name: 'Pass for now' }));
  await screen.findByRole('heading', { name: 'No new developers to discover yet.' });
  userEvent.click(screen.getByRole('button', { name: 'Revisit passed profiles' }));
  await screen.findByRole('heading', { name: 'Developer One' });
  userEvent.click(within(screen.getByRole('group', { name: 'Filter developer roles' })).getByRole('button', { name: 'Technical artist' }));
  await waitFor(() => expect(test.repo.saveFilters).toHaveBeenCalledWith(account.id, expect.objectContaining({ roles: ['Technical artist'] })));
  userEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0]);
  await screen.findByRole('button', { name: 'Sign in' });
  expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument();
});

test('a stale account load cannot reveal the previous member after sign-out', async () => {
  const test = harness(); let finish;
  test.repo.load.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  test.mount(); await waitFor(() => expect(test.repo.load).toHaveBeenCalled());
  test.emit('SIGNED_OUT', null);
  await screen.findByRole('button', { name: 'Sign in' });
  await act(async () => finish(workspace()));
  expect(screen.queryByRole('heading', { name: 'Developer One' })).not.toBeInTheDocument();
});

test('a late initial session lookup cannot override a newer sign-out event', async () => {
  const test = harness(); let finish;
  test.client.auth.getSession.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  test.mount(); test.emit('SIGNED_OUT', null);
  await screen.findByRole('button', { name: 'Sign in' });
  await act(async () => finish({ data: { session: { user: account } } }));
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  expect(test.repo.load).not.toHaveBeenCalled();
});
