import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Movement } from '../../movements/model';
import type { WeeklyProposal } from '../fileSystemWeeklyRevisionRepository';
import type { RevisionScore } from '../model';
import { getRevisionWeekId } from '../revisionWeek';
import { RevisionRating } from './RevisionRating';

type RevisionPageProps = {
  loadProposal: () => Promise<WeeklyProposal>;
  rateMovement: (id: string, rating: RevisionScore) => Promise<Movement>;
};

type PageState =
  | { status: 'loading' }
  | { status: 'loaded'; proposal: WeeklyProposal }
  | { status: 'error'; message: string };

export function RevisionPage({ loadProposal, rateMovement }: RevisionPageProps) {
  const location = useLocation();
  const [state, setState] = useState<PageState>({ status: 'loading' });

  useEffect(() => {
    let isCurrent = true;
    let displayedWeek: string | undefined;

    function load() {
      void loadProposal().then(
        (proposal) => {
          if (isCurrent) {
            displayedWeek = proposal.weekId;
            setState({ status: 'loaded', proposal });
          }
        },
        (error: unknown) => {
          if (isCurrent) {
            setState({
              status: 'error',
              message: error instanceof Error ? error.message : 'Impossible de lire les revisions.',
            });
          }
        },
      );
    }

    load();
    const refreshWeek = () => {
      if (getRevisionWeekId(new Date()) !== displayedWeek) {
        load();
      }
    };
    const interval = window.setInterval(refreshWeek, 30_000);
    window.addEventListener('focus', refreshWeek);

    return () => {
      isCurrent = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshWeek);
    };
  }, [loadProposal]);

  function updateRatedMovement(ratedMovement: Movement) {
    setState((current) =>
      current.status === 'loaded'
        ? {
            status: 'loaded',
            proposal: {
              ...current.proposal,
              movements: current.proposal.movements.map((movement) =>
                movement.id === ratedMovement.id ? ratedMovement : movement,
              ),
            },
          }
        : current,
    );
  }

  return (
    <main className="library-shell revision-page">
      <header className="level-list-header">
        <Link to="/" className="back-link">
          Bibliotheque
        </Link>
      </header>

      <p className="eyebrow">Ton programme de revision</p>
      <h1>Revisions de la semaine</h1>
      <p className="form-introduction">Retrouve les mouvements proposes pour cette semaine.</p>

      {typeof location.state?.notice === 'string' && (
        <p className="connection-note" role="status">
          {location.state.notice}
        </p>
      )}

      {state.status === 'loading' && <p className="loading-message">Chargement des revisions...</p>}

      {state.status === 'error' && (
        <p className="connection-error" role="alert">
          {state.message}
        </p>
      )}

      {state.status === 'loaded' && state.proposal.totalMovements === 0 && (
        <section className="empty-level" aria-labelledby="empty-revisions-title">
          <h2 id="empty-revisions-title">Aucun mouvement dans la bibliotheque</h2>
          <p>Ajoute un mouvement pour commencer a reviser.</p>
          <Link to="/movements/new" className="add-button">
            Ajouter un mouvement
          </Link>
        </section>
      )}

      {state.status === 'loaded' &&
        state.proposal.totalMovements > 0 &&
        state.proposal.movements.length === 0 && (
          <section className="empty-level" aria-labelledby="empty-revisions-title">
            <h2 id="empty-revisions-title">Aucun mouvement a proposer cette semaine</h2>
            <p>
              {state.proposal.selectedCount === 0
                ? 'Les mouvements proposes la semaine precedente sont exclus du tirage cette semaine.'
                : 'Les mouvements proposes cette semaine ont ete supprimes.'}
            </p>
          </section>
        )}

      {state.status === 'loaded' && state.proposal.movements.length > 0 && (
        <ol className="revision-list">
          {state.proposal.movements.map((movement) => (
            <li key={movement.id}>
              <Link to={`/movements/${movement.id}`} state={{ fromRevisions: true }}>
                {movement.name}
              </Link>
              <RevisionRating
                movement={movement}
                rateMovement={rateMovement}
                onRated={updateRatedMovement}
              />
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
