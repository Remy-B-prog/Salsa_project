import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { FileSystemMovementRepository } from '../fileSystemMovementRepository';
import {
  HAND_TAGS,
  LEVELS,
  MASTERY_LEVELS,
  type HandTag,
  type Level,
  type MasteryLevel,
  type Movement,
} from '../model';

type LevelMovementListProps = {
  directory: FileSystemDirectoryHandle;
};

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; level: Level; movements: Movement[] }
  | { status: 'error'; level: Level; message: string };

export function LevelMovementList({ directory }: LevelMovementListProps) {
  const { level: levelParameter } = useParams();
  const location = useLocation();
  const level = parseLevel(levelParameter);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [handFilter, setHandFilter] = useState<{ level: Level; value: HandTag | '' }>();
  const [masteryFilter, setMasteryFilter] = useState<{ level: Level; value: MasteryLevel | '' }>();

  useEffect(() => {
    if (!level) {
      return;
    }

    let isCurrent = true;

    void new FileSystemMovementRepository(directory).listByLevel(level).then(
      (movements) => {
        if (isCurrent) {
          setState({ status: 'loaded', level, movements });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setState({
            status: 'error',
            level,
            message: error instanceof Error ? error.message : 'Impossible de lire les mouvements.',
          });
        }
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [directory, level]);

  if (!level) {
    return <Navigate to="/" replace />;
  }

  const currentState: LoadState =
    state.status !== 'loading' && state.level !== level ? { status: 'loading' } : state;
  const selectedHandTag = handFilter?.level === level ? handFilter.value : '';
  const selectedMastery = masteryFilter?.level === level ? masteryFilter.value : '';
  const visibleMovements =
    currentState.status === 'loaded'
      ? currentState.movements.filter(
          (movement) =>
            (!selectedHandTag || movement.handTag === selectedHandTag) &&
            (!selectedMastery || movement.mastery === selectedMastery),
        )
      : [];

  return (
    <main className="library-shell level-list-shell">
      <header className="level-list-header">
        <Link to="/" className="back-link">
          Bibliotheque
        </Link>
        <Link to="/movements/new" className="add-button">
          Ajouter un mouvement
        </Link>
      </header>

      <p className="eyebrow">Niveau {level}</p>
      <h1>Mouvements du niveau {level}</h1>
      {typeof location.state?.notice === 'string' && (
        <p className="connection-note" role="status">
          {location.state.notice}
        </p>
      )}

      {currentState.status === 'loading' && (
        <p className="loading-message">Chargement des mouvements...</p>
      )}

      {currentState.status === 'error' && (
        <p className="connection-error" role="alert">
          {currentState.message}
        </p>
      )}

      {currentState.status === 'loaded' && (
        <div className="level-filters">
          <div className="form-field level-filter">
            <label htmlFor="level-hand-filter">Mains</label>
            <select
              id="level-hand-filter"
              value={selectedHandTag}
              onChange={(event) =>
                setHandFilter({ level, value: event.target.value as HandTag | '' })
              }
            >
              <option value="">Tous</option>
              {HAND_TAGS.map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field level-filter">
            <label htmlFor="level-mastery-filter">Maitrise</label>
            <select
              id="level-mastery-filter"
              value={selectedMastery}
              onChange={(event) =>
                setMasteryFilter({ level, value: event.target.value as MasteryLevel | '' })
              }
            >
              <option value="">Tous</option>
              {MASTERY_LEVELS.map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {currentState.status === 'loaded' && currentState.movements.length === 0 && (
        <section className="empty-level" aria-labelledby="empty-level-title">
          <h2 id="empty-level-title">Aucun mouvement dans ce niveau</h2>
          <p>Ajoute une fiche pour garder un repere apres le prochain cours.</p>
          <Link to="/movements/new" className="add-button">
            Ajouter un mouvement
          </Link>
        </section>
      )}

      {currentState.status === 'loaded' &&
        currentState.movements.length > 0 &&
        visibleMovements.length === 0 && (
          <section className="empty-level" aria-labelledby="filtered-empty-title">
            <h2 id="filtered-empty-title">Aucun mouvement pour ce filtre</h2>
            <p>Essaie d'autres filtres ou affiche tous les mouvements du niveau.</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setHandFilter({ level, value: '' });
                setMasteryFilter({ level, value: '' });
              }}
            >
              Afficher tous les mouvements
            </button>
          </section>
        )}

      {currentState.status === 'loaded' && visibleMovements.length > 0 && (
        <ol className="movement-list">
          {visibleMovements.map((movement) => (
            <li key={movement.id}>
              <Link to={`/movements/${movement.id}`}>{movement.name}</Link>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}

function parseLevel(value: string | undefined): Level | undefined {
  const parsedValue = Number(value);
  return LEVELS.find((level) => level === parsedValue);
}
