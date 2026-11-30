# Proposition hebdomadaire

Implementation : `src/features/revisions/fileSystemWeeklyRevisionRepository.ts`

Test : `src/features/revisions/fileSystemWeeklyRevisionRepository.test.ts`

## Stockage

`LibraryDocument.weeklyRevisions` conserve la proposition courante `{ weekId, movementIds }` et, si elle date de la semaine precedente, la proposition precedente. Le champ est facultatif pour les anciennes bibliotheques. `openLibrary` valide les identifiants de semaine, au plus dix identifiants de mouvements distincts, et l'enchainement des deux periodes. Une proposition vide est enregistree : elle ne doit pas etre regeneree a chaque ouverture.

Les ecritures de mouvements, les appreciations et la reprise des nettoyages de medias conservent ce champ. L'etat appartient au dossier local de la bibliotheque et reste disponible apres reconnexion de ce dossier.

## Renouvellement

`FileSystemWeeklyRevisionRepository.getProposal()` determine la periode courante en `Europe/Paris`. Si sa proposition est deja enregistree, elle retrouve les mouvements encore presents dans l'ordre stocke sans effectuer de nouveau tirage. Une fiche creee ou une appreciation ajoutee en cours de semaine n'en change pas la selection. Une fiche supprimee disparait de l'affichage, sans etre remplacee pendant la semaine.

Pour une nouvelle periode, le depot exclut les identifiants de la proposition immediatement precedente, puis utilise le [tirage pondere](weekly-draw.md) avec les scores courants. Une proposition plus ancienne ne provoque aucune exclusion apres une semaine sans ouverture. Le tirage retourne jusqu'a dix mouvements ; s'il n'en reste aucun, le depot enregistre une liste vide pour cette semaine. La prochaine periode reutilise alors tous les candidats eligibles.

`WeeklyProposal` retourne les mouvements encore presents, le nombre total de fiches et le nombre de mouvements initialement proposes. La [page Revisions](components/RevisionPage.md) distingue ainsi une bibliotheque vide, une semaine sans candidat eligible et une proposition dont les fiches ont ensuite ete supprimees.
