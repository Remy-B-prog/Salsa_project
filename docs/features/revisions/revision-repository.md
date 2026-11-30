# Depot de notation

Implementation : `src/features/revisions/fileSystemRevisionRepository.ts`

Test : `src/features/revisions/fileSystemRevisionRepository.test.ts`

## Responsabilite

`FileSystemRevisionRepository.rate(id, rating)` enregistre une appreciation entiere de `1` a `5` dans le dossier de bibliotheque locale. Les fiches sans `revisionScore` ont un score effectif de `1`, retourne par `getRevisionScore` dans `src/features/revisions/model.ts`.

L'operation lit et valide les fiches, refuse une note invalide ou une seconde appreciation pendant la meme semaine `Europe/Paris`, puis remplace le score par la note et enregistre `lastReviewedWeek` dans `library.json`. Le score n'est pas additionne ; ni les autres champs ni les medias ne changent.

Une erreur d'ecriture laisse la fiche precedente active et la notation peut etre retentee. Un mouvement absent et une seconde notation retournent des erreurs avec les codes `not-found` et `already-reviewed`.

Le modele des mouvements conserve les champs caches lors d'une modification de fiche, sans stocker d'historique des appreciations ni afficher le score dans l'interface.
