import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Movement } from '../../movements/model';
import type { RevisionScore } from '../model';
import { getRevisionWeekId } from '../revisionWeek';
import { RevisionRating } from './RevisionRating';

const movement: Movement = {
  id: 'cross-body-lead',
  name: 'Cross body lead',
  level: 2,
  notes: 'Keep the connection.',
  schemaImagePaths: [],
  createdAt: '2026-10-23T12:00:00.000Z',
};

function renderRating(
  initialMovement: Movement = movement,
  rateMovement = vi.fn().mockImplementation(async (_id: string, rating: RevisionScore) => ({
    ...initialMovement,
    revisionScore: rating,
    lastReviewedWeek: getRevisionWeekId(new Date()),
  })),
) {
  const onRated = vi.fn();

  function Rating() {
    const [currentMovement, setCurrentMovement] = useState(initialMovement);
    return (
      <RevisionRating
        movement={currentMovement}
        rateMovement={rateMovement}
        onRated={(ratedMovement) => {
          setCurrentMovement(ratedMovement);
          onRated(ratedMovement);
        }}
      />
    );
  }

  render(<Rating />);
  return { rateMovement, onRated };
}

describe('RevisionRating', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('requires a rating and confirms a successful revision without displaying the hidden score', async () => {
    const { rateMovement, onRated } = renderRating();

    expect(screen.getByRole('heading', { name: 'Noter Cross body lead' })).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Choisir une note',
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la note' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choisis une note entre 1 et 5.');
    expect(rateMovement).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('combobox', { name: 'Note sur 5' }), {
      target: { value: '1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la note' }));

    await waitFor(() => expect(rateMovement).toHaveBeenCalledWith(movement.id, 1));
    expect(onRated).toHaveBeenCalledWith(
      expect.objectContaining({
        revisionScore: 1,
        lastReviewedWeek: getRevisionWeekId(new Date()),
      }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Note enregistree pour cette semaine.',
    );
    expect(screen.queryByRole('combobox', { name: 'Note sur 5' })).not.toBeInTheDocument();
    expect(screen.queryByText('Score de revision')).not.toBeInTheDocument();
  });

  it('keeps the selected rating after a failed save and lets the user retry', async () => {
    const rated: Movement = {
      ...movement,
      revisionScore: 4,
      lastReviewedWeek: getRevisionWeekId(new Date()),
    };
    const rateMovement = vi
      .fn()
      .mockRejectedValueOnce(new Error('Ecriture impossible.'))
      .mockResolvedValueOnce(rated);
    renderRating(movement, rateMovement);

    const rating = screen.getByRole('combobox', { name: 'Note sur 5' });
    fireEvent.change(rating, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la note' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ecriture impossible.');
    expect(rating).toHaveValue('4');

    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la note' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Note enregistree');
    expect(rateMovement).toHaveBeenCalledTimes(2);
  });

  it('allows rating again after Friday at 18:00 in Paris', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-09T16:59:00.000Z'));
    const previouslyRated: Movement = {
      ...movement,
      lastReviewedWeek: '2026-01-02',
      revisionScore: 2,
    };
    renderRating(previouslyRated);

    expect(screen.getByRole('status')).toHaveTextContent('Note enregistree');
    cleanup();
    vi.setSystemTime(new Date('2026-01-09T17:00:00.000Z'));
    renderRating(previouslyRated);

    expect(screen.getByRole('combobox', { name: 'Note sur 5' })).toBeInTheDocument();
  });

  it('keeps rating controls independently labelled for multiple suggested movements', () => {
    const rateMovement = vi.fn();
    render(
      <>
        <RevisionRating movement={movement} rateMovement={rateMovement} onRated={vi.fn()} />
        <RevisionRating
          movement={{ ...movement, id: 'inside-turn', name: 'Inside turn' }}
          rateMovement={rateMovement}
          onRated={vi.fn()}
        />
      </>,
    );

    const selects = screen.getAllByRole('combobox', { name: 'Note sur 5' });
    expect(selects).toHaveLength(2);
    expect(selects[0].id).not.toBe(selects[1].id);
  });
});
