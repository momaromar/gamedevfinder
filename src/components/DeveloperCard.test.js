import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { DeveloperCard } from './DeveloperCard';
import { emptyProfile } from '../lib/repository';
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

beforeAll(() => {
  if (!window.PointerEvent) window.PointerEvent = class PointerEvent extends MouseEvent {
    constructor(type, options) { super(type, options); this.pointerId = options.pointerId; }
  };
});

test('horizontal dragging collaborates or passes, while vertical gestures preserve the card', () => {
  const pass = jest.fn(); const collaborate = jest.fn();
  const person = { ...emptyProfile({ id: 'test' }), name: 'Test Developer' };
  render(<DeveloperCard person={person} onPass={pass} onCollaborate={collaborate} onExpand={jest.fn()} />);
  const card = screen.getByRole('article');
  const swipe = (x, y) => {
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: x, clientY: y });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: x, clientY: y });
  };
  swipe(210, 60);
  expect(pass).not.toHaveBeenCalled(); expect(collaborate).not.toHaveBeenCalled();
  swipe(350, 205);
  expect(collaborate).toHaveBeenCalledTimes(1);
  swipe(50, 205);
  expect(pass).toHaveBeenCalledTimes(1);
});

test('busy cards ignore pointer gestures until the database operation finishes', () => {
  const collaborate = jest.fn(); const pass = jest.fn();
  render(<DeveloperCard person={{ ...emptyProfile({ id: 'test' }), name: 'Test Developer' }} onPass={pass} onCollaborate={collaborate} onExpand={jest.fn()} disabled />);
  const card = screen.getByRole('article');
  fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(card, { pointerId: 1, clientX: 300, clientY: 100 });
  fireEvent.pointerUp(card, { pointerId: 1, clientX: 300, clientY: 100 });
  expect(collaborate).not.toHaveBeenCalled(); expect(pass).not.toHaveBeenCalled();
});
