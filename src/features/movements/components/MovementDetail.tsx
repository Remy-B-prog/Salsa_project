import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { Movement, MovementDeletionResult } from '../model';
import { getTimeStepLabel, getTimeStepSeriesIndex, TIME_STEP_SERIES } from '../timeStepCount';
import { MovementVideo } from './MovementVideo';
import { SchemaViewer } from './SchemaViewer';

type MovementDetailProps = {
  getMovement: (id: string) => Promise<Movement | undefined>;
  loadMedia: (path: string) => Promise<string>;
  deleteMovement: (id: string) => Promise<MovementDeletionResult>;
};

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; movement: Movement }
  | { status: 'missing' }
  | { status: 'error'; message: string };

export function MovementDetail({ getMovement, loadMedia, deleteMovement }: MovementDetailProps) {
  const { movementId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const fromRevisions = location.state?.fromRevisions === true;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [isConfirmingDeletion, setIsConfirmingDeletion] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionError, setDeletionError] = useState<string>();

  useEffect(() => {
    if (!movementId) {
      return;
    }

    let isCurrent = true;

    void getMovement(movementId).then(
      (movement) => {
        if (isCurrent) {
          setState(movement ? { status: 'loaded', movement } : { status: 'missing' });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'Impossible de lire ce mouvement.',
          });
        }
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [getMovement, movementId]);

  if (state.status === 'loading') {
    return <DetailMessage message="Chargement du mouvement..." />;
  }

  if (state.status === 'missing') {
    return <DetailMessage message="Ce mouvement est introuvable." />;
  }

  if (state.status === 'error') {
    return <DetailMessage message={state.message} isError />;
  }

  const { movement } = state;

  async function deleteCurrentMovement(): Promise<void> {
    setIsDeleting(true);
    setDeletionError(undefined);

    try {
      const result = await deleteMovement(movement.id);
      navigate(fromRevisions ? '/revisions' : `/levels/${movement.level}`, {
        replace: true,
        state: {
          notice: result.cleanupPending
            ? 'Fiche supprimee. Le nettoyage des medias locaux sera repris a la prochaine ouverture.'
            : 'Fiche supprimee.',
        },
      });
    } catch (error) {
      setDeletionError(
        error instanceof Error ? error.message : 'Impossible de supprimer ce mouvement.',
      );
      setIsDeleting(false);
    }
  }

  return (
    <main className="library-shell movement-detail">
      <header className="level-list-header">
        <Link to={fromRevisions ? '/revisions' : `/levels/${movement.level}`} className="back-link">
          {fromRevisions ? 'Revisions' : `Niveau ${movement.level}`}
        </Link>
        <Link to={`/movements/${movement.id}/edit`} className="secondary-button">
          Modifier le mouvement
        </Link>
      </header>

      <p className="eyebrow">Niveau {movement.level}</p>
      <h1>{movement.name}</h1>

      {(movement.mastery || movement.handTag) && (
        <div className="movement-tags">
          {movement.mastery && (
            <p className="mastery-tag" data-mastery={movement.mastery} title="Maitrise">
              {movement.mastery}
            </p>
          )}
          {movement.handTag && (
            <p className="hand-tag" title="Mains">
              {movement.handTag}
            </p>
          )}
        </div>
      )}

      <section className="detail-section" aria-labelledby="notes-title">
        <h2 id="notes-title">Notes</h2>
        <p className="movement-notes">{movement.notes}</p>
      </section>

      {movement.timeSteps?.length ? (
        <section className="detail-section" aria-labelledby="time-steps-title">
          <h2 id="time-steps-title">Description temps par temps</h2>
          {TIME_STEP_SERIES.map((series, seriesIndex) => {
            const steps = movement.timeSteps?.filter(
              (step) => getTimeStepSeriesIndex(step.time) === seriesIndex,
            );

            return steps?.length ? (
              <div className="time-step-series" key={series}>
                <h3>{series}</h3>
                <ul className="time-step-list">
                  {steps.map((step) => (
                    <li key={step.time}>
                      <strong>{getTimeStepLabel(step.time)}</strong>
                      <p>{step.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null;
          })}
        </section>
      ) : null}

      <SchemaViewer imagePaths={movement.schemaImagePaths} loadMedia={loadMedia} />
      {movement.video && <MovementVideo source={movement.video} loadMedia={loadMedia} />}

      <section className="detail-section detail-danger-zone" aria-labelledby="deletion-title">
        <h2 id="deletion-title">Supprimer cette fiche</h2>
        <p>La fiche et ses medias locaux seront supprimes definitivement.</p>
        <button
          type="button"
          className="danger-button"
          onClick={() => setIsConfirmingDeletion(true)}
        >
          Supprimer le mouvement
        </button>
      </section>

      {isConfirmingDeletion && (
        <div className="confirmation-backdrop">
          <section
            className="confirmation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
          >
            <h2 id="delete-dialog-title">Supprimer « {movement.name} » ?</h2>
            <p id="delete-dialog-description">
              Cette action supprime definitivement la fiche et ses medias locaux. Elle ne peut pas
              etre annulee.
            </p>
            {deletionError && (
              <p className="connection-error" role="alert">
                {deletionError}
              </p>
            )}
            <div className="confirmation-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setIsConfirmingDeletion(false)}
                disabled={isDeleting}
              >
                Annuler
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void deleteCurrentMovement()}
                disabled={isDeleting}
              >
                {isDeleting ? 'Suppression...' : 'Supprimer definitivement'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function DetailMessage({ message, isError = false }: { message: string; isError?: boolean }) {
  return (
    <main className="library-shell future-screen">
      <p
        className={isError ? 'connection-error' : 'loading-message'}
        role={isError ? 'alert' : undefined}
      >
        {message}
      </p>
      <Link to="/" className="secondary-button">
        Retour a la bibliotheque
      </Link>
    </main>
  );
}
