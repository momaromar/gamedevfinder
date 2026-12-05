import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { STORAGE_KEY } from './state/AppState';

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY));
const navigate = name => userEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name }));
beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('passes a developer, persists the pass, and revisits them', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Pass for now' }));
  expect(screen.getByRole('heading', { name: 'Leo Martínez' })).toBeInTheDocument();
  expect(saved().passes).toEqual(['maya']);
  userEvent.click(screen.getByRole('button', { name: /Revisit passed profiles/ }));
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
});

test('cancels a pitch without moving the deck and sends a pending request', () => {
  render(<App />);
  const openPitch = () => userEvent.click(screen.getByRole('button', { name: 'Let’s collaborate' }));
  openPitch();
  expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
  openPitch();
  fireEvent.change(screen.getByLabelText('Your collaboration pitch'), { target: { value: '   ' } });
  expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Your collaboration pitch'), { target: { value: 'Let’s build a cozy forest game.' } });
  userEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Leo Martínez' })).toBeInTheDocument();
  expect(saved().requests[0]).toMatchObject({ recipient: 'maya', status: 'pending', pitch: 'Let’s build a cozy forest game.' });
  navigate(/Requests/);
  userEvent.click(screen.getByRole('tab', { name: /Sent/ }));
  expect(screen.getByText('Let’s build a cozy forest game.')).toBeInTheDocument();
  expect(screen.queryByText('maya@example.com')).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'View full profile' }));
  expect(screen.getByText('Contact details are shared after a request is accepted.')).toBeInTheDocument();
  expect(screen.queryByText('maya@example.com')).not.toBeInTheDocument();
});

test('accepts incoming requests to reveal contacts and keeps declined contacts hidden', () => {
  render(<App />);
  navigate(/Requests/);
  expect(screen.queryByText('amara@example.com')).not.toBeInTheDocument();
  const amara = screen.getByRole('button', { name: 'Amara Okafor' }).closest('article');
  userEvent.click(within(amara).getByRole('button', { name: 'Accept request' }));
  expect(screen.getByRole('tab', { name: /Connections/ })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('link', { name: 'amara@example.com' })).toBeInTheDocument();
  expect(screen.getByText('amara_demo')).toBeInTheDocument();
  userEvent.click(screen.getByRole('tab', { name: /Received/ }));
  const jin = screen.getByRole('button', { name: 'Jin Park' }).closest('article');
  userEvent.click(within(jin).getByRole('button', { name: 'Decline' }));
  expect(within(jin).getByText('Declined')).toBeInTheDocument();
  expect(screen.queryByText('jin@example.com')).not.toBeInTheDocument();
  expect(saved().requests.find(r => r.sender === 'jin').status).toBe('declined');
});

test('combines roles, engines, and genres, then clears an empty result', () => {
  render(<App />);
  userEvent.click(within(screen.getByRole('group', { name: 'Filter developer roles' })).getByRole('button', { name: 'Gameplay programmer' }));
  userEvent.click(within(screen.getByRole('group', { name: 'Filter game engines' })).getByRole('button', { name: 'Godot' }));
  userEvent.click(screen.getByRole('button', { name: 'Choose game genres' }));
  userEvent.click(screen.getByRole('checkbox', { name: 'Horror', exact: true }));
  userEvent.click(screen.getByRole('button', { name: /Apply selections/ }));
  expect(screen.getByRole('heading', { name: 'Your people are still out there.' })).toBeInTheDocument();
  expect(saved().filters).toEqual({ roles: ['Gameplay programmer'], engines: ['Godot'], genreIds: ['horror'] });
  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
});

test('searches catalog aliases and categories, applies future tags independently, and cancels past edits', () => {
  render(<App />);
  navigate('My Profile');
  userEvent.click(screen.getByRole('button', { name: 'Edit future game types' }));
  const search = screen.getByRole('textbox', { name: 'Search game types' });
  fireEvent.change(search, { target: { value: 'rpg' } });
  expect(screen.getByRole('checkbox', { name: 'Role-playing' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('checkbox', { name: 'Role-playing' }));
  fireEvent.change(search, { target: { value: '' } });
  userEvent.click(screen.getByRole('button', { name: 'Visual styles', exact: true }));
  expect(screen.queryByRole('checkbox', { name: 'Role-playing' })).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('checkbox', { name: 'Watercolor' }));
  userEvent.click(screen.getByRole('button', { name: /Apply selections/ }));
  userEvent.click(screen.getByRole('button', { name: 'Edit past game types' }));
  userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(saved().profile.wantTagIds).toEqual(expect.arrayContaining(['role-playing', 'watercolor', 'cozy']));
  expect(saved().profile.madeTagIds).toEqual(['platformer', 'pixel-art', 'single-player']);
});

test('persists edited profiles and portfolio projects across remounts', () => {
  const app = render(<App />);
  navigate('My Profile');
  fireEvent.change(screen.getByLabelText('Name', { exact: true }), { target: { value: 'Avery Test' } });
  userEvent.click(screen.getByRole('button', { name: 'Add project' }));
  fireEvent.change(screen.getByLabelText('Project title'), { target: { value: 'Test Garden' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'A tiny gardening prototype.' } });
  userEvent.click(screen.getByRole('button', { name: 'Choose project game types' }));
  userEvent.click(screen.getByRole('checkbox', { name: 'Farming simulation' }));
  userEvent.click(screen.getByRole('button', { name: /Apply selections/ }));
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));
  expect(saved().profile.projects).toHaveLength(1);
  userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(saved().profile.projects).toHaveLength(2);
  app.unmount(); render(<App />); navigate('My Profile');
  expect(screen.getByLabelText('Name', { exact: true })).toHaveValue('Avery Test');
  expect(screen.getByRole('heading', { name: 'Test Garden' })).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Edit Test Garden' }));
  fireEvent.change(screen.getByLabelText('Project title'), { target: { value: 'Garden 2' } });
  userEvent.click(screen.getByRole('button', { name: 'Save project' }));
  userEvent.click(screen.getByRole('button', { name: 'Remove Small Steps' }));
  userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(saved().profile.projects).toHaveLength(1);
  expect(saved().profile.projects[0]).toMatchObject({ title: 'Garden 2', tagIds: ['farming-simulation'] });
  userEvent.click(screen.getByRole('button', { name: 'Remove Garden 2' }));
  userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(saved().profile.projects).toEqual([]);
  expect(screen.getByText('No games yet? You’re still in the right place.')).toBeInTheDocument();
});

test('recovers malformed storage and resets changed demo data after confirmation', () => {
  localStorage.setItem(STORAGE_KEY, '{broken');
  render(<App />);
  expect(screen.getByRole('alert')).toHaveTextContent('A fresh demo has been restored');
  userEvent.click(screen.getByRole('button', { name: 'Pass for now' }));
  userEvent.click(screen.getAllByRole('button', { name: 'Reset demo', exact: true })[0]);
  userEvent.click(screen.getByRole('button', { name: 'Keep exploring' }));
  expect(saved().passes).toEqual(['maya']);
  userEvent.click(screen.getAllByRole('button', { name: 'Reset demo', exact: true })[0]);
  userEvent.click(screen.getByRole('button', { name: 'Reset demo data' }));
  expect(saved().passes).toEqual([]);
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
});

test('keeps the app usable when browser storage fails', () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError'); });
  render(<App />);
  expect(screen.getByRole('alert')).toHaveTextContent('Changes will last for this session only');
  userEvent.click(screen.getByRole('button', { name: 'Pass for now' }));
  expect(screen.getByRole('heading', { name: 'Leo Martínez' })).toBeInTheDocument();
});

test('offers manual copying when the clipboard is unavailable', async () => {
  const original = navigator.clipboard;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error('Unavailable')) } });
  render(<App />);
  navigate(/Requests/);
  userEvent.click(screen.getByRole('tab', { name: /Connections/ }));
  userEvent.click(screen.getByRole('button', { name: "Copy Priya Shah's email" }));
  await waitFor(() => expect(screen.getByLabelText(/Clipboard unavailable/)).toHaveValue('priya@example.com'));
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: original });
});

test('recovers from structurally invalid saves rather than rendering broken profiles', () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, profile: { name: 'Missing fields' } }));
  render(<App />);
  expect(screen.getByRole('alert')).toHaveTextContent('A fresh demo has been restored');
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
});

test('traps focus in dialogs and restores it on Escape', () => {
  render(<App />);
  const trigger = screen.getByRole('button', { name: 'Let’s collaborate' });
  userEvent.click(trigger);
  expect(screen.getByLabelText('Your collaboration pitch')).toHaveFocus();
  const close = screen.getByRole('button', { name: /Close A great game/ });
  close.focus();
  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

test('handles horizontal swipes without treating vertical scrolling as a pass', () => {
  const NativePointerEvent = window.PointerEvent;
  window.PointerEvent = MouseEvent;
  render(<App />);
  const card = screen.getByRole('article', { name: /Maya Chen/ });
  fireEvent.pointerDown(card, { button: 0, clientX: 200, clientY: 100 });
  fireEvent.pointerMove(card, { clientX: 205, clientY: 200 });
  fireEvent.pointerUp(card, { clientX: 40, clientY: 250 });
  expect(screen.getByRole('heading', { name: 'Maya Chen' })).toBeInTheDocument();
  fireEvent.pointerDown(card, { button: 0, clientX: 200, clientY: 100 });
  fireEvent.pointerMove(card, { clientX: 50, clientY: 105 });
  fireEvent.pointerUp(card, { clientX: 50, clientY: 105 });
  expect(screen.getByRole('heading', { name: 'Leo Martínez' })).toBeInTheDocument();
  const next = screen.getByRole('article', { name: /Leo Martínez/ });
  fireEvent.pointerDown(next, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(next, { clientX: 260, clientY: 100 });
  fireEvent.pointerUp(next, { clientX: 260, clientY: 100 });
  expect(screen.getByRole('dialog', { name: 'A great game starts with hello.' })).toBeInTheDocument();
  window.PointerEvent = NativePointerEvent;
});
