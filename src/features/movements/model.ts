import type { RevisionScore } from '../revisions/model';

export const LEVELS = [1, 2, 3, 4] as const;

export type Level = (typeof LEVELS)[number];

export const MASTERY_LEVELS = [
  'A apprendre',
  'à travailler',
  'à perfectionner',
  'maitrisé',
] as const;

export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

export const HAND_TAGS = [
  'Main droite Main droite',
  'Main gauche Main gauche',
  'main en face',
] as const;

export type HandTag = (typeof HAND_TAGS)[number];

export type MovementTimeStep = { time: number; description: string };

export type VideoSource =
  { kind: 'external-url'; url: string } | { kind: 'local-file'; path: string; mimeType: string };

export type Movement = {
  id: string;
  name: string;
  level: Level;
  notes: string;
  mastery?: MasteryLevel;
  handTag?: HandTag;
  timeSteps?: MovementTimeStep[];
  revisionScore?: RevisionScore;
  lastReviewedWeek?: string;
  schemaImagePaths: string[];
  video?: VideoSource;
  createdAt: string;
};

export type CreateMovementInput = {
  name: string;
  level: Level;
  notes: string;
  mastery?: MasteryLevel;
  handTag?: HandTag;
  timeSteps?: MovementTimeStep[];
  schemaImages?: File[];
  video?: { kind: 'external-url'; url: string } | { kind: 'local-file'; file: File };
};

export type MovementDeletionResult = {
  cleanupPending: boolean;
};

export type SchemaImageUpdate = { kind: 'existing'; path: string } | { kind: 'new'; file: File };

export type VideoUpdateSource = VideoSource | { kind: 'local-file'; file: File };

export type UpdateMovementInput = {
  name: string;
  level: Level;
  notes: string;
  mastery?: MasteryLevel;
  handTag?: HandTag;
  timeSteps?: MovementTimeStep[];
  schemaImages?: SchemaImageUpdate[];
  video?: VideoUpdateSource;
};

export interface MovementRepository {
  create(input: CreateMovementInput): Promise<Movement>;
  getById(id: string): Promise<Movement | undefined>;
  listByLevel(level: Level): Promise<Movement[]>;
  delete(id: string): Promise<MovementDeletionResult>;
  update(id: string, input: UpdateMovementInput): Promise<Movement>;
}
