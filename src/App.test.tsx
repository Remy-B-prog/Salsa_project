import { act, cleanup, render, screen } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as libraryConnection from './features/library/libraryConnection';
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
});
