# RevisionRating

Implementation : `src/features/revisions/components/RevisionRating.tsx`

Test : `src/features/revisions/components/RevisionRating.test.tsx`

## Responsabilite

Affiche le formulaire de notation sur 5, avec les choix numeriques `1` a `5` sans qualificatif, pour chaque mouvement propose sur la page `#/revisions`. La fiche detaillee du mouvement n'affiche pas cette action.

## Comportement

- Le choix d'une note est obligatoire. L'enregistrement passe par `rateMovement` et la fiche est actualisee via `onRated` apres succes.
- Une appreciation deja enregistree pour la semaine courante `Europe/Paris` rend le formulaire indisponible ; le composant actualise la semaine au retour du focus et tant que la page reste ouverte.
- Les identifiants des champs incluent l'identifiant du mouvement afin que plusieurs formulaires soient accessibles sur la meme page.
- Une erreur d'ecriture est affichee et la note saisie reste en place pour permettre un nouvel essai.
- Seule la confirmation de la semaine courante est visible apres la notation : ni score cache ni historique ne sont affiches.
