import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import AddStoreDialog from './AddStoreDialog';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

const renderDialog = (onAdded = vi.fn()) => {
  render(<AddStoreDialog stores={['Costco', 'Other']} customStores={[]} onAdded={onAdded} onCancel={vi.fn()} />);
  return onAdded;
};

describe('Manage stores', () => {
  it('saves a normalized store name', () => {
    const onAdded = renderDialog();
    fireEvent.change(screen.getByLabelText('Store name'), { target: { value: '  Whole   Foods  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add store' }));
    expect(onAdded).toHaveBeenCalledWith('Whole Foods');
  }, 60000);

  it('rejects duplicates and invalid names', () => {
    const onAdded = renderDialog();
    const input = screen.getByLabelText('Store name');
    fireEvent.change(input, { target: { value: 'costco' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add store' }));
    expect(screen.getByRole('alert')).toHaveTextContent('already');
    fireEvent.change(input, { target: { value: 'Bad/Store' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add store' }));
    expect(screen.getByRole('alert')).toHaveTextContent('valid');
    expect(onAdded).not.toHaveBeenCalled();
  }, 60000);

  it('shows a retryable error when saving fails', async () => {
    renderDialog(vi.fn().mockRejectedValue(new Error('offline')));
    fireEvent.change(screen.getByLabelText('Store name'), { target: { value: 'Whole Foods' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add store' }));
    expect(await screen.findByRole('alert', {}, { timeout: 15000 })).toHaveTextContent('Could not add');
    expect(screen.getByRole('button', { name: 'Add store' })).toBeEnabled();
  }, 60000);
});
