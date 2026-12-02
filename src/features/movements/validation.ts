import {
  LEVELS,
  MASTERY_LEVELS,
  HAND_TAGS,
  type CreateMovementInput,
  type HandTag,
  type Level,
  type MasteryLevel,
  type Movement,
  type MovementTimeStep,
  type VideoSource,
} from './model';
import { isRevisionScore, type RevisionScore } from '../revisions/model';
import { isRevisionWeekId } from '../revisions/revisionWeek';
import { MAX_TIME_STEPS } from './timeStepCount';

export class MovementValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MovementValidationError';
  }
}

export function validateCreateMovement(input: CreateMovementInput): void {
  if (!input.name.trim()) {
    throw new MovementValidationError('Le nom du mouvement est obligatoire.');
  }

  if (!isLevel(input.level)) {
    throw new MovementValidationError('Le niveau doit etre compris entre 1 et 4.');
  }

  if (!input.notes.trim()) {
    throw new MovementValidationError('Les notes du mouvement sont obligatoires.');
  }

  validateMastery(input.mastery);
  validateHandTag(input.handTag);
  parseTimeSteps(input.timeSteps);

  const schemaImages = input.schemaImages ?? [];

  if (schemaImages.length !== 0 && schemaImages.length !== 8) {
    throw new MovementValidationError('Un schema doit contenir exactement huit images.');
  }

  if (schemaImages.some((image) => !image.type.startsWith('image/'))) {
    throw new MovementValidationError('Chaque element du schema doit etre une image.');
  }

  if (!input.video) {
    return;
  }

  if (input.video.kind === 'external-url') {
    validateExternalVideoUrl(input.video.url);
    return;
  }

  if (!input.video.file.type.startsWith('video/')) {
    throw new MovementValidationError('Le fichier choisi doit etre une video.');
  }
}

export function parseMovement(value: unknown): Movement {
  if (!isRecord(value)) {
    throw new MovementValidationError('Un mouvement enregistre est invalide.');
  }

  const {
    id,
    name,
    level,
    notes,
    mastery,
    handTag,
    timeSteps,
    revisionScore,
    lastReviewedWeek,
    schemaImagePaths,
    video,
    createdAt,
  } = value;

  if (
    typeof id !== 'string' ||
    !id ||
    typeof name !== 'string' ||
    !name.trim() ||
    !isLevel(level) ||
    typeof notes !== 'string' ||
    !notes.trim() ||
    typeof createdAt !== 'string' ||
    !createdAt ||
    !isSchemaPaths(schemaImagePaths)
  ) {
    throw new MovementValidationError('Un mouvement enregistre est invalide.');
  }

  const parsedVideo = video === undefined ? undefined : parseVideoSource(video);
  validateMastery(mastery);
  validateHandTag(handTag);
  const parsedTimeSteps = parseTimeSteps(timeSteps);
  validateRevisionScore(revisionScore);

  if (lastReviewedWeek !== undefined && !isRevisionWeekId(lastReviewedWeek)) {
    throw new MovementValidationError('La derniere semaine de revision est invalide.');
  }

  return {
    id,
    name,
    level,
    notes,
    ...(mastery !== undefined ? { mastery } : {}),
    ...(handTag !== undefined ? { handTag } : {}),
    ...(parsedTimeSteps.length ? { timeSteps: parsedTimeSteps } : {}),
    ...(revisionScore !== undefined ? { revisionScore } : {}),
    ...(lastReviewedWeek !== undefined ? { lastReviewedWeek } : {}),
    schemaImagePaths,
    ...(parsedVideo ? { video: parsedVideo } : {}),
    createdAt,
  };
}

export function validateMastery(value: unknown): asserts value is MasteryLevel | undefined {
  if (value !== undefined && !MASTERY_LEVELS.includes(value as MasteryLevel)) {
    throw new MovementValidationError('Le niveau de maitrise est invalide.');
  }
}

export function validateHandTag(value: unknown): asserts value is HandTag | undefined {
  if (value !== undefined && !HAND_TAGS.includes(value as HandTag)) {
    throw new MovementValidationError('Le tag de mains est invalide.');
  }
}

function validateRevisionScore(value: unknown): asserts value is RevisionScore | undefined {
  if (value !== undefined && !isRevisionScore(value)) {
    throw new MovementValidationError('Le score de revision est invalide.');
  }
}

export function parseTimeSteps(value: unknown): MovementTimeStep[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value) || value.length > MAX_TIME_STEPS) {
    throw new MovementValidationError('Les temps du mouvement sont invalides.');
  }

  const seenTimes = new Set<number>();
  const steps: MovementTimeStep[] = [];

  for (const step of value) {
    if (!isRecord(step)) {
      throw new MovementValidationError('Les temps du mouvement sont invalides.');
    }

    const { time, description } = step;

    if (
      typeof time !== 'number' ||
      !Number.isInteger(time) ||
      time < 1 ||
      time > MAX_TIME_STEPS ||
      typeof description !== 'string' ||
      !description.trim() ||
      seenTimes.has(time)
    ) {
      throw new MovementValidationError('Les temps du mouvement sont invalides.');
    }

    seenTimes.add(time);
    steps.push({ time, description: description.trim() });
  }

  return steps.sort((a, b) => a.time - b.time);
}

function parseVideoSource(value: unknown): VideoSource {
  if (!isRecord(value) || typeof value.kind !== 'string') {
    throw new MovementValidationError('La source video est invalide.');
  }

  if (value.kind === 'external-url' && typeof value.url === 'string') {
    validateExternalVideoUrl(value.url);
    return { kind: 'external-url', url: value.url };
  }

  if (
    value.kind === 'local-file' &&
    typeof value.path === 'string' &&
    value.path &&
    typeof value.mimeType === 'string' &&
    value.mimeType.startsWith('video/')
  ) {
    return { kind: 'local-file', path: value.path, mimeType: value.mimeType };
  }

  throw new MovementValidationError('La source video est invalide.');
}

function validateExternalVideoUrl(value: string): void {
  try {
    const url = new URL(value);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new MovementValidationError('L URL video doit utiliser http ou https.');
    }
  } catch (error) {
    if (error instanceof MovementValidationError) {
      throw error;
    }

    throw new MovementValidationError('L URL video est invalide.');
  }
}

function isLevel(value: unknown): value is Level {
  return typeof value === 'number' && LEVELS.includes(value as Level);
}

function isSchemaPaths(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    (value.length === 0 || value.length === 8) &&
    value.every((path) => typeof path === 'string' && path)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
