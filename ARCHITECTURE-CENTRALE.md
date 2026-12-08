# Architecture centrale obligatoire — Mon Nuage

> **Cette application est une interface connectée. Mon Univers est l'unique cerveau, stockage et système de gestion.**

Mon Nuage sert à consulter, saisir, modifier et utiliser les éléments de son domaine : la vie personnelle et les documents personnels.

Aucun programme métier, fichier, donnée, compte, paramètre ou sauvegarde ne doit être conservé de façon autonome dans ce dépôt ou dans l'infrastructure de cette application. Toutes les opérations persistantes passent par le projet central Mon Univers (`lsvfgknxxbhpsgptfxwt`) avec l'espace strictement réservé `mon-nuage`.

Le contenu de cet espace reste isolé des trois autres applications. La consultation et le travail peuvent se faire depuis cette interface ou depuis Mon Univers ; les enregistrements et sauvegardes sont centralisés dans Mon Univers.

Ne pas utiliser un ancien projet Supabase, une base indépendante, IndexedDB ou localStorage comme stockage métier ou sauvegarde. Un cache temporaire n'est permis que s'il n'est pas la source de vérité, s'il est synchronisé et s'il ne contient pas une copie persistante autonome.

Avant toute modification, lire cette charte et vérifier que chaque lecture/écriture utilise les services centraux, l'espace `mon-nuage`, et les politiques de sécurité correspondantes. Ne jamais couper un ancien stockage avant migration et vérification des données utiles.

Publication : GitHub et Cloudflare uniquement. Pas de Vercel ni Netlify.


## Directive opérationnelle — centralisation prioritaire et remise à zéro

Cette directive prévaut sur toute ancienne consigne ambiguë.

- Mon Univers est le seul système autorisé à conserver durablement les fichiers, données, programmes métier, paramètres, comptes et sauvegardes des quatre applications.
- Les quatre sites ne sont que des vitrines/interfaces : ils transmettent les lectures et écritures aux services centraux de Mon Univers. Ils ne créent aucun stockage autonome, aucune base séparée et aucune sauvegarde locale persistante.
- Tout nouvel ajout ou toute modification doit être enregistré immédiatement dans l'espace central correspondant (mon-nuage, ma-gestion-web, ma-musique ou espace-creatif). L'interface ne doit annoncer un enregistrement réussi qu'après confirmation du service central.
- Les données d'essai de l'ancien stockage Mon Nuage, dont les 68 objets physiques, sont à abandonner et supprimer via l'API Storage officielle. Elles ne doivent pas être réimportées ni conservées comme données de référence.
- Avant de verrouiller les écritures indépendantes, inventorier et transférer les seules données utiles des quatre applications. Une fois la centralisation opérationnelle et les écritures centrales raccordées, désactiver les écritures autonomes sur chaque vitrine et afficher explicitement : « Stockage centralisé dans Mon Univers — aucun enregistrement indépendant sur ce site. »
- Ne jamais supprimer des objets Storage par SQL direct : utiliser exclusivement l'API Storage.
- GitHub + Cloudflare uniquement. Aucun déploiement Vercel ou Netlify.

**État de préparation :** le projet Supabase central est actif et les quatre espaces privés sont créés. Leur inventaire récent indiquait zéro objet dans ces quatre buckets et zéro ligne dans app_records ; la centralisation complète des données et des envois n'est donc pas encore validée. Les vérifications matérielles attendront les disques et le boîtier.


## Messagerie partagée Mon Univers

La messagerie et les autorisations de boîtes sont gérées exclusivement dans Mon Univers. Cette interface affiche un résumé des comptes et des messages centralisés via le service authentifié `mail-hub`, puis renvoie vers la messagerie centrale pour la gestion complète. Aucun mot de passe, jeton fournisseur, message ou compte de messagerie ne doit être stocké dans ce dépôt ni dans une base locale. La synchronisation est déclenchée par le service central et les comptes restent cloisonnés par utilisateur.


## Règle générale obligatoire — intégrations universelles

Lire également `REGLE-GENERALE-MON-UNIVERS.md` avant toute intervention. Cette règle prévaut sur toute ancienne consigne contradictoire.

Mon Univers est le centre unique de connexion, d'autorisation, de gestion et de stockage de toutes les applications et de tous les services, existants ou futurs (notamment Facebook, WhatsApp, Google Drive, YouTube et messageries). Toute nouvelle entrée doit réutiliser le système central de connecteurs de Mon Univers et ses mécanismes officiels d'authentification/API. Les capacités réelles et limites de chaque fournisseur doivent être respectées ; aucun accès ne doit être simulé.

Cette application conserve sa propre identité et son interface, mais travaille sur son espace logique cloisonné dans les données centrales communes. Les créations et modifications autorisées doivent être visibles depuis cette application et depuis Mon Univers, sans stockage métier parallèle ni copie indépendante. Les secrets et jetons restent côté serveur. Aucun nouveau bucket, projet Supabase ou système de connexion autonome ne doit être créé.

Avant de coder, inspecter les services centraux existants et vérifier ce qui fonctionne réellement. Ne jamais annoncer une intégration ou une synchronisation comme terminée sans test concluant.


## Dossiers en mosaïque et personnalisation centralisée

La page Fichiers présente les dossiers en mosaïque responsive. Chaque tuile affiche le nom du dossier et, à droite, un médaillon circulaire personnalisable. Le médaillon accepte un symbole/émoticône libre ou l'import d'un fichier de tout type ; les formats image disposent d'un aperçu, les autres formats affichent un pictogramme de type de fichier. L'interface et les tuiles restent entièrement transparentes : aucun fond opaque ni effet de verre dépoli ne doit masquer l'arrière-plan.

Les personnalisations sont indexées par l'identifiant stable du dossier, jamais par son nom. Les métadonnées sont conservées dans `public.app_preferences` avec `owner_id`, `app_slug='mon-nuage'` et la clé `folder-customizations-v1`. Les fichiers importés sont stockés dans le bucket privé central `mon-univers`, sous le chemin cloisonné `{user_id}/mon-nuage/folder-customizations/`, vérifiés après envoi, puis indexés via les services centraux de stockage (`storage_file_index` et `storage_file_replicas`).

Aucune personnalisation durable ne doit dépendre de `localStorage`. Les anciennes fonctions locales `folder-covers.js` et `folder-symbols.js` ne sont plus chargées par la page Fichiers dans cette branche ; leurs données locales historiques ne sont pas automatiquement supprimées ni considérées comme migrées. Le remplacement ne supprime pas les anciens objets de stockage. Toute opération de nettoyage ultérieure devra inventorier les références et utiliser l'API Storage officielle.

Les formats non image sont acceptés comme pièces jointes de personnalisation, mais ne sont pas exécutés dans la page. Les formats 3D, audio, vidéo, documents et fichiers inconnus reçoivent un pictogramme adapté ; aucun contenu HTML ou script importé n'est exécuté.


## Composant universel de dossiers Mon Univers / FIFOU

La page Fichiers utilise maintenant le composant commun `MonUniversFolderMosaic`, dont la source de référence est `Mon-Univers/shared/folder-mosaic.js` et `Mon-Univers/shared/folder-mosaic.css`. Le code est embarqué dans ce dépôt sous `assets/folder-mosaic.*` pour permettre le chargement depuis le domaine Mon Nuage.

Chaque dossier conserve son identifiant central stable et reçoit un médaillon circulaire personnalisable à droite du nom. Les anciennes personnalisations de la clé `folder-customizations-v1` restent compatibles. Les préférences sont dans `app_preferences` avec `app_slug='mon-nuage'`; les nouveaux médias sont enregistrés dans le bucket central privé `mon-univers`, cloisonnés sous `{user_id}/mon-nuage/folder-customizations/{folder_id}/...`, vérifiés par taille et SHA-256 et inscrits dans l'index central et les réplicas.

Les fichiers importés de tout type sont conservés comme ressources de personnalisation ; seuls les formats image sont affichés en aperçu, les autres reçoivent un pictogramme. Aucun fichier importé n'est exécuté. Les tuiles et médaillons sont entièrement transparents et conservent l'identité rose/violette de Mon Nuage.

L'ancien script `folder-customization.js` n'est plus chargé par la page Fichiers ; le fichier source est conservé dans le dépôt pour l'instant et n'est pas exécuté. Les anciens objets de stockage ne sont pas supprimés automatiquement.
