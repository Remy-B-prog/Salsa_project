import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { initializeLibrary, writeLibrary } from '../../library/libraryStorage';
import { createMemoryDirectory } from '../../library/test/createMemoryDirectory';
import type { HandTag, Level, MasteryLevel } from '../model';
import { LevelMovementList } from './LevelMovementList';

function movement(
  id: string,
  name: string,
  level: Level,
  handTag?: HandTag,
  mastery?: MasteryLevel,
) {
  return {
    id,
    name,
    level,
    notes: 'Keep the connection.',
    schemaImagePaths: [],
    createdAt: '2026-10-23T12:00:00.000Z',
    ...(handTag ? { handTag } : {}),
    ...(mastery ? { mastery } : {}),
  };
}

function renderLevelList(directory: FileSystemDirectoryHandle, route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/levels/:level" element={<LevelMovementList directory={directory} />} />
        <Route path="/" element={<p>Library home</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LevelMovementList', () => {
  afterEach(cleanup);

  it('shows only the movements stored in the selected level', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [
        {
          id: 'cross-body-lead',
          name: 'Cross body lead',
          level: 2,
          notes: 'Guide the follower across the line.',
          schemaImagePaths: [],
          video: { kind: 'external-url', url: 'https://example.com/cross-body-lead' },
          createdAt: '2026-10-23T12:00:00.000Z',
        },
        {
          id: 'basic-step',
          name: 'Basic step',
          level: 1,
          notes: 'Keep the timing.',
          schemaImagePaths: [],
          video: { kind: 'external-url', url: 'https://example.com/basic-step' },
          createdAt: '2026-10-23T12:00:00.000Z',
        },
      ],
    });

    renderLevelList(directory.handle, '/levels/2');

    expect(await screen.findByRole('link', { name: 'Cross body lead' })).toHaveAttribute(
      'href',
      '/movements/cross-body-lead',
    );
    expect(screen.queryByRole('link', { name: 'Basic step' })).not.toBeInTheDocument();
  });

  it('shows an empty state with an add-movement link', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);

    renderLevelList(directory.handle, '/levels/4');

    const emptyStateTitle = await screen.findByRole('heading', {
      name: 'Aucun mouvement dans ce niveau',
    });
    const emptyState = emptyStateTitle.closest('section');

    expect(emptyState).not.toBeNull();
    expect(
      within(emptyState as HTMLElement).getByRole('link', { name: 'Ajouter un mouvement' }),
    ).toHaveAttribute('href', '/movements/new');
    expect(screen.getByLabelText('Mains')).toHaveValue('');
    expect(screen.getByLabelText('Maitrise')).toHaveValue('');
  });

  it.each([1, 2, 3, 4] as const)(
    'filters hand tags within level %i without changing the stored library',
    async (level) => {
      const directory = createMemoryDirectory();
      await initializeLibrary(directory.handle);
      await writeLibrary(directory.handle, {
        version: 1,
        movements: [
          movement('right', 'Right hands', level, 'Main droite Main droite'),
          movement('left', 'Left hands', level, 'Main gauche Main gauche'),
          movement('front', 'Facing hands', level, 'main en face'),
          movement('untagged', 'No hand tag', level),
          movement('other', 'Another level', level === 4 ? 1 : 4, 'Main droite Main droite'),
        ],
      });
      const originalLibrary = directory.readFile('library.json');

      renderLevelList(directory.handle, `/levels/${level}`);

      const filter = await screen.findByLabelText('Mains');
      expect(filter).toHaveValue('');
      expect(screen.getAllByRole('listitem')).toHaveLength(4);
      expect(screen.queryByRole('link', { name: 'Another level' })).not.toBeInTheDocument();

      for (const [tag, name, id] of [
        ['Main droite Main droite', 'Right hands', 'right'],
        ['Main gauche Main gauche', 'Left hands', 'left'],
        ['main en face', 'Facing hands', 'front'],
      ] as const) {
        fireEvent.change(filter, { target: { value: tag } });
        expect(screen.getAllByRole('listitem')).toHaveLength(1);
        expect(screen.getByRole('link', { name })).toHaveAttribute('href', `/movements/${id}`);
        expect(screen.queryByRole('link', { name: 'No hand tag' })).not.toBeInTheDocument();
      }

      fireEvent.change(filter, { target: { value: '' } });
      expect(screen.getAllByRole('listitem')).toHaveLength(4);
      expect(directory.readFile('library.json')).toBe(originalLibrary);
    },
  );

  it('distinguishes a filtered-out list from an empty level and allows resetting', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [movement('right', 'Right hands', 2, 'Main droite Main droite')],
    });

    renderLevelList(directory.handle, '/levels/2');

    const filter = await screen.findByLabelText('Mains');
    fireEvent.change(filter, { target: { value: 'main en face' } });

    expect(
      screen.getByRole('heading', { name: 'Aucun mouvement pour ce filtre' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Aucun mouvement dans ce niveau' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Right hands' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Afficher tous les mouvements' }));

    expect(filter).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Right hands' })).toBeInTheDocument();
  });

  it.each([1, 2, 3, 4] as const)(
    'filters the four mastery values in level %i without writing to the library',
    async (level) => {
      const directory = createMemoryDirectory();
      await initializeLibrary(directory.handle);
      await writeLibrary(directory.handle, {
        version: 1,
        movements: [
          movement('learn', 'To learn', level, undefined, 'A apprendre'),
          movement('work', 'To work', level, undefined, 'à travailler'),
          movement('refine', 'To refine', level, undefined, 'à perfectionner'),
          movement('master', 'Mastered', level, undefined, 'maitrisé'),
          movement('untagged', 'No mastery', level),
          movement('other', 'Another level', level === 4 ? 1 : 4, undefined, 'A apprendre'),
        ],
      });
      const originalLibrary = directory.readFile('library.json');

      renderLevelList(directory.handle, `/levels/${level}`);

      const filter = await screen.findByLabelText('Maitrise');
      expect(filter).toHaveValue('');
      expect(screen.getAllByRole('listitem')).toHaveLength(5);
      expect(screen.queryByRole('link', { name: 'Another level' })).not.toBeInTheDocument();

      for (const [value, name, id] of [
        ['A apprendre', 'To learn', 'learn'],
        ['à travailler', 'To work', 'work'],
        ['à perfectionner', 'To refine', 'refine'],
        ['maitrisé', 'Mastered', 'master'],
      ] as const) {
        fireEvent.change(filter, { target: { value } });
        expect(screen.getAllByRole('listitem')).toHaveLength(1);
        expect(screen.getByRole('link', { name })).toHaveAttribute('href', `/movements/${id}`);
        expect(screen.queryByRole('link', { name: 'No mastery' })).not.toBeInTheDocument();
      }

      fireEvent.change(filter, { target: { value: '' } });
      expect(screen.getAllByRole('listitem')).toHaveLength(5);
      expect(directory.readFile('library.json')).toBe(originalLibrary);
    },
  );

  it('combines both filters and resets either one independently or both after no results', async () => {
    const directory = createMemoryDirectory();
    await initializeLibrary(directory.handle);
    await writeLibrary(directory.handle, {
      version: 1,
      movements: [
        movement('right-learn', 'Right to learn', 2, 'Main droite Main droite', 'A apprendre'),
        movement('right-master', 'Right mastered', 2, 'Main droite Main droite', 'maitrisé'),
        movement('left-learn', 'Left to learn', 2, 'Main gauche Main gauche', 'A apprendre'),
        movement('untagged', 'No tags', 2),
      ],
    });

    renderLevelList(directory.handle, '/levels/2');

    const handFilter = await screen.findByLabelText('Mains');
    const masteryFilter = screen.getByLabelText('Maitrise');
    fireEvent.change(handFilter, { target: { value: 'Main droite Main droite' } });
    fireEvent.change(masteryFilter, { target: { value: 'A apprendre' } });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Right to learn' })).toBeInTheDocument();

    fireEvent.change(handFilter, { target: { value: '' } });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Left to learn' })).toBeInTheDocument();
    expect(masteryFilter).toHaveValue('A apprendre');

    fireEvent.change(handFilter, { target: { value: 'Main gauche Main gauche' } });
    fireEvent.change(masteryFilter, { target: { value: '' } });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Left to learn' })).toBeInTheDocument();

    fireEvent.change(masteryFilter, { target: { value: 'maitrisé' } });
    expect(
      screen.getByRole('heading', { name: 'Aucun mouvement pour ce filtre' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Aucun mouvement dans ce niveau' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Afficher tous les mouvements' }));
    expect(handFilter).toHaveValue('');
    expect(masteryFilter).toHaveValue('');
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });
});
