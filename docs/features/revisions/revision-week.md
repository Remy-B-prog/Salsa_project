# Semaine de revision

Implementation : `src/features/revisions/revisionWeek.ts`

Test : `src/features/revisions/revisionWeek.test.ts`

## Periode

Une semaine de revision commence le vendredi a 18 h dans le fuseau `Europe/Paris` et se termine le vendredi suivant a 18 h. `getRevisionWeekId(date)` retourne la date civile du vendredi de debut au format `AAAA-MM-JJ`.

La fonction determine d'abord la date et l'heure locales avec `Intl.DateTimeFormat`, puis revient au vendredi precedent si le vendredi courant n'a pas encore atteint 18 h. Ce calcul utilise le fuseau de Paris plutot que l'heure locale de l'ordinateur : le changement d'heure d'ete ou d'hiver est pris en compte.

`isRevisionWeekId` refuse une date impossible ou qui ne correspond pas a un vendredi ; la validation des fiches persistées utilise cette regle pour `lastReviewedWeek`.

## Verification

Les tests couvrent le passage de 17 h 59 a 18 h en hiver et en ete, les vendredis entourant les changements d'heure et les dimanches de transition.
