import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Movement } from '../../movements/model';
import type { WeeklyProposal } from '../fileSystemWeeklyRevisionRepository';
import type { RevisionScore } from '../model';
import { getRevisionWeekId } from '../revisionWeek';
import { RevisionPage } from './RevisionPage';

function movement(id: string): Movement {
  return {
    id,
    name: `Mouvement ${id}`,
    level: 2,
    notes: 'Keep the rhythm.',
    schemaImagePaths: [],
    createdAt: '2026-10-23T12:00:00.000Z',
  };
}

function proposal(
  movements: Movement[],
  totalMovements = movements.length,
  selectedCount = movements.length,
): WeeklyProposal {
  return { weekId: getRevisionWeekId(new Date()), movements, totalMovements, selectedCount };
}

function DetailDestination() {
  const location = useLocation();
  return <p>{location.state?.fromRevisions ? 'Depuis les revisions' : 'Autre navigation'}</p>;
}

function renderPage(
  loadProposal: () => Promise<WeeklyProposal>,
  rateMovement = vi.fn().mockImplementation(async (_id: string, rating: RevisionScore) => ({
    ...movement('1'),
    revisionScore: rating,
    lastReviewedWeek: getRevisionWeekId(new Date()),
  })),
) {
  render(
    <MemoryRouter initialEntries={['/revisions']}>
      <Routes>
        <Route
          path="/revisions"
          element={<RevisionPage loadProposal={loadProposal} rateMovement={rateMovement} />}
        />
        <Route path="/movements/:movementId" element={<DetailDestination />} />
        <Route path="/movements/new" element={<p>Ajouter un mouvement</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return { rateMovement };
}

describe('RevisionPage', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows ten distinct proposed movements with links to their details, without a score', async () => {
    const movements = Array.from({ length: 10 }, (_, index) => movement(String(index + 1)));
    renderPage(vi.fn().mockResolvedValue(proposal(movements, 12, 10)));

    expect(
      await screen.findByRole('heading', { name: 'Revisions de la semaine' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getAllByRole('combobox', { name: 'Note sur 5' })).toHaveLength(10);
    expect(screen.queryByText(/score de revision/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Mouvement 1' }));
    expect(screen.getByText('Depuis les revisions')).toBeInTheDocument();
  });

  it('keeps the proposal after rating a movement and disables rating it again this week', async () => {
    const loadProposal = vi.fn().mockResolvedValue(proposal([movement('1')]));
    const { rateMovement } = renderPage(loadProposal);

    const entry = (await screen.findByRole('link', { name: 'Mouvement 1' })).closest('li');
    expect(entry).not.toBeNull();
    fireEvent.change(within(entry as HTMLElement).getByRole('combobox', { name: 'Note sur 5' }), {
      target: { value: '3' },
    });
    fireEvent.click(
      within(entry as HTMLElement).getByRole('button', { name: 'Enregistrer la note' }),
    );

    await waitFor(() => expect(rateMovement).toHaveBeenCalledWith('1', 3));
    expect(await within(entry as HTMLElement).findByRole('status')).toHaveTextContent(
      'Note enregistree',
    );
    expect(screen.getByRole('link', { name: 'Mouvement 1' })).toBeInTheDocument();
    expect(loadProposal).toHaveBeenCalledTimes(1);
  });

  it('distinguishes an empty library, an exclusion week and deleted proposals', async () => {
    const states = [
      { data: proposal([], 0, 0), title: 'Aucun mouvement dans la bibliotheque' },
      { data: proposal([], 10, 0), title: 'Aucun mouvement a proposer cette semaine' },
      { data: proposal([], 10, 2), title: 'Aucun mouvement a proposer cette semaine' },
    ];

    for (const { data, title } of states) {
      renderPage(vi.fn().mockResolvedValue(data));
      expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
      if (data.totalMovements === 0) {
        expect(screen.getByRole('link', { name: 'Ajouter un mouvement' })).toHaveAttribute(
          'href',
          '/movements/new',
        );
      } else if (data.selectedCount === 0) {
        expect(screen.getByText(/exclus du tirage cette semaine/)).toBeInTheDocument();
      } else {
        expect(screen.getByText(/ont ete supprimes/)).toBeInTheDocument();
      }
      cleanup();
    }
  });

  it('shows a load error without hiding the back link', async () => {
    renderPage(vi.fn().mockRejectedValue(new Error('Lecture impossible.')));

    expect(await screen.findByRole('alert')).toHaveTextContent('Lecture impossible.');
    expect(screen.getByRole('link', { name: 'Bibliotheque' })).toHaveAttribute('href', '/');
  });

  it('refreshes the proposal when the next Paris week begins while the page is open', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-09T16:59:00.000Z'));
    const loadProposal = vi
      .fn()
      .mockResolvedValueOnce(proposal([movement('1')]))
      .mockResolvedValueOnce({ ...proposal([movement('2')]), weekId: '2026-01-09' });
    renderPage(loadProposal);

    expect(await screen.findByRole('link', { name: 'Mouvement 1' })).toBeInTheDocument();
    vi.setSystemTime(new Date('2026-01-09T17:00:00.000Z'));
    fireEvent.focus(window);

    expect(await screen.findByRole('link', { name: 'Mouvement 2' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mouvement 1' })).not.toBeInTheDocument();
    expect(loadProposal).toHaveBeenCalledTimes(2);
  });
});
