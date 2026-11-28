import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LibraryConnectionScreen } from './LibraryConnectionScreen';

afterEach(() => vi.unstubAllGlobals());

describe('LibraryConnectionScreen', () => {
  it('calls the creation and opening actions from their buttons', () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn());
    const onCreate = vi.fn();
    const onOpen = vi.fn();

    render(<LibraryConnectionScreen onCreate={onCreate} onOpen={onOpen} />);

    fireEvent.click(screen.getByRole('button', { name: 'Creer une bibliotheque' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir une bibliotheque' }));

    expect(onCreate).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
