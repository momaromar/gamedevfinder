import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TagPicker from './TagPicker';

test('catalog categories, aliases, counts and clear controls commit only on Apply', () => {
  const apply = jest.fn(); const close = jest.fn();
  render(<TagPicker title="Game types" value={['cozy']} onApply={apply} onClose={close} />);
  userEvent.click(within(screen.getByRole('group', { name: 'Game type categories' })).getByRole('button', { name: 'Visual styles' }));
  expect(screen.queryByRole('checkbox', { name: 'Cozy' })).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('checkbox', { name: 'Pixel art' }));
  expect(screen.getByText('2 selected')).toBeInTheDocument();
  expect(apply).not.toHaveBeenCalled();
  userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  userEvent.click(screen.getByRole('button', { name: 'All types' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Search game types' }), { target: { value: 'rpg' } });
  userEvent.click(screen.getByRole('checkbox', { name: 'Role-playing' }));
  userEvent.click(screen.getByRole('button', { name: 'Apply selections (1)' }));
  expect(apply).toHaveBeenCalledWith(['role-playing']);
  expect(close).toHaveBeenCalled();
});

test('cancel discards draft selection changes and genre filters exclude non-genres', () => {
  const apply = jest.fn(); const close = jest.fn();
  render(<TagPicker title="Desired genres" value={['cozy']} onApply={apply} onClose={close} genresOnly />);
  expect(screen.queryByRole('checkbox', { name: 'Pixel art' })).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('checkbox', { name: 'Horror' }));
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(close).toHaveBeenCalled();
  expect(apply).not.toHaveBeenCalled();
});
