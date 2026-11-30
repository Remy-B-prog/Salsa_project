import { useEffect, useState } from 'react';
import type { Movement } from '../../movements/model';
import { type RevisionScore, REVISION_SCORES } from '../model';
import { getRevisionWeekId } from '../revisionWeek';

type RevisionRatingProps = {
  movement: Movement;
  rateMovement: (id: string, rating: RevisionScore) => Promise<Movement>;
  onRated: (movement: Movement) => void;
};

export function RevisionRating({ movement, rateMovement, onRated }: RevisionRatingProps) {
  const [rating, setRating] = useState<RevisionScore | ''>('');
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [weekId, setWeekId] = useState(() => getRevisionWeekId(new Date()));
  const titleId = `revision-${movement.id}-title`;
  const ratingId = `revision-${movement.id}-rating`;

  useEffect(() => {
    const refreshWeek = () => setWeekId(getRevisionWeekId(new Date()));
    const interval = window.setInterval(refreshWeek, 30_000);
    window.addEventListener('focus', refreshWeek);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshWeek);
    };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!rating) {
      setError('Choisis une note entre 1 et 5.');
      return;
    }

    setIsSaving(true);
    setError(undefined);

    try {
      onRated(await rateMovement(movement.id, rating));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible d enregistrer la note.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="revision-rating" aria-labelledby={titleId}>
      <h3 id={titleId}>Noter {movement.name}</h3>
      {movement.lastReviewedWeek === weekId ? (
        <p className="connection-note" role="status">
          Note enregistree pour cette semaine. Vous pourrez de nouveau noter ce mouvement vendredi a
          18 h.
        </p>
      ) : (
        <>
          <p>Apres votre revision, donnez une note sur 5 de maitrise.</p>
          <form className="revision-rating-form" onSubmit={(event) => void save(event)} noValidate>
            <div className="form-field">
              <label htmlFor={ratingId}>Note sur 5</label>
              <select
                id={ratingId}
                value={rating}
                onChange={(event) => {
                  setRating(
                    event.target.value ? (Number(event.target.value) as RevisionScore) : '',
                  );
                  setError(undefined);
                }}
              >
                <option value="">Choisir une note</option>
                {REVISION_SCORES.map((value) => (
                  <option value={value} key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="add-button" disabled={isSaving}>
              {isSaving ? 'Enregistrement...' : 'Enregistrer la note'}
            </button>
          </form>
          {error && (
            <p className="connection-error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
