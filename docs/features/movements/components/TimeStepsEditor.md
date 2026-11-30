# TimeStepsEditor

Implementation : `src/features/movements/components/TimeStepsEditor.tsx`

## Responsabilite

Edite les descriptions textuelles des temps 1 a 18 dans les formulaires de creation et de modification, independamment des images du schema.

## Props

| Prop       | Type                                  | Role                                      |
| ---------- | ------------------------------------- | ----------------------------------------- |
| `value`    | `MovementTimeStep[]`                  | Lignes affichees et deja renseignees.     |
| `onChange` | `(steps: MovementTimeStep[]) => void` | Met a jour les lignes dans le formulaire. |

## Comportement

- Les temps libres peuvent etre ajoutes dans n'importe quel ordre jusqu'a 18 ; un meme numero ne peut etre ajoute deux fois.
- Chaque description peut etre corrigee ou retiree. Les formulaires n'envoient pas les lignes dont le texte reste vide.
- Les anciennes fiches sans `timeSteps` affichent un editeur vide ; aucune ligne n'est ajoutee automatiquement.
