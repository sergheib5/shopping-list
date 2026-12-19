import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ShoppingList from './ShoppingList';

vi.mock('../components/Header', () => ({ default: () => null }));
vi.mock('../firebase/db', () => ({
  subscribeToShoppingList: receive => {
    receive([
      { id: '1', name: 'Apple', checked: true },
      { id: '2', name: 'Apple juice', salad: 'Drinks', checked: false },
      { id: '3', name: 'Bread' },
    ]);
    return () => {};
  },
  subscribeToMenu: () => () => {},
  subscribeToStores: () => () => {},
}));

describe('Remaining shopping items', () => {
  it('toggles checked rows without clearing search, grouping or overall progress', () => {
    render(<MemoryRouter><ShoppingList /></MemoryRouter>);
    const remaining = screen.getByRole('button', { name: '2 left to get' });
    fireEvent.change(screen.getByPlaceholderText('Search items'), { target: { value: 'apple' } });
    fireEvent.click(screen.getByLabelText('Group by meal'));
    fireEvent.click(remaining);
    expect(remaining).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 of 3 checked')).toBeInTheDocument();
    expect(screen.getByText('1 left to get')).toBeInTheDocument();
    expect(screen.queryByText('Apple')).toBeNull();
    expect(screen.getByText('Apple juice')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Drinks' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show checked items' }));
    expect(screen.getByText('Apple')).toBeInTheDocument();
    expect(screen.queryByText('Bread')).toBeNull();
    expect(remaining).toHaveAttribute('aria-pressed', 'false');
  });
});
