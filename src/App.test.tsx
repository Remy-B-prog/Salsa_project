import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as libraryConnection from './features/library/libraryConnection';
import { initializeLibrary, openLibrary, writeLibrary } from './features/library/libraryStorage';
import { createMemoryDirectory } from './features/library/test/createMemoryDirectory';
import App from './App';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders the local library connection screen when no directory is remembered', async () => {
    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Connecter votre bibliotheque' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Creer une bibliotheque' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ouvrir une bibliotheque' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Chrome ou Edge');
    expect(screen.getByRole('button', { name: 'Ouvrir une bibliotheque' })).toBeDisabled();
  });

  it('leaves the loading screen if automatic reconnection never settles', async () => {
    vi.stubGlobal('showDirectoryPicker', vi.fn());
    vi.spyOn(libraryConnection, 'restoreSavedLibrary').mockImplementation(
      () => new Promise(() => {}),
    );
    vi.useFakeTimers();

    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );

    expect(screen.getByText('Chargement de la bibliotheque...')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(
      screen.getByRole('heading', { name: 'Connecter votre bibliotheque' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('reconnexion automatique');
    expect(screen.getByRole('button', { name: 'Ouvrir une bibliotheque' })).toBeEnabled();
  });

  it('opens the weekly revisions page from the library and rates a movement there', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [
        {
          id: 'inside-turn',
          name: 'Inside turn',
          level: 2,
          notes: 'Keep the rhythm.',
          schemaImagePaths: [],
          createdAt: '2026-10-23T12:00:00.000Z',
        },
      ],
    });
    vi.spyOn(libraryConnection, 'restoreSavedLibrary').mockResolvedValue({
      directory: directory.handle,
      library: await openLibrary(directory.handle),
    });

    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );

    fireEvent.click(await screen.findByRole('link', { name: 'Revisions' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Inside turn' }));
    const returnLink = await screen.findByRole('link', { name: 'Revisions' });
    expect(returnLink).toHaveAttribute('href', '#/revisions');
    expect(screen.queryByRole('combobox', { name: 'Note sur 5' })).not.toBeInTheDocument();

    fireEvent.click(returnLink);
    fireEvent.change(await screen.findByRole('combobox', { name: 'Note sur 5' }), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la note' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Note enregistree');
    await waitFor(async () => {
      const library = await openLibrary(directory.handle);
      expect(library.movements[0]).toMatchObject({ revisionScore: 2 });
      expect(library.weeklyRevisions?.current.movementIds).toEqual(['inside-turn']);
    });
  });
});
