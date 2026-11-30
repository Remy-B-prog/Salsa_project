# Revisions hebdomadaires

La fonctionnalite de revision se trouve dans `src/features/revisions/`, separee des composants de la bibliotheque de mouvements. Les fiches gardent seulement les metadonnees cachees `revisionScore` et `lastReviewedWeek` necessaires aux revisions.

- [Calendrier Europe/Paris](revision-week.md) : periode du vendredi 18 h au vendredi suivant.
- [Depot de notation](revision-repository.md) : remplacement du score cache, une seule appreciation par semaine.
- [RevisionRating](components/RevisionRating.md) : formulaire de notation des mouvements sur la page `Revisions`.
- [Tirage pondere](weekly-draw.md) : selection de dix mouvements distincts au maximum, hors proposition de la semaine precedente.
- [Proposition hebdomadaire](weekly-proposal.md) : selection stable et conservee dans le dossier local entre deux vendredis 18 h `Europe/Paris`.
- [RevisionPage](components/RevisionPage.md) : page dediee `#/revisions`, accessible depuis l'accueil de la bibliotheque.

La proposition et la notation sont affichees sur la page dediee sans exposer les scores caches.
