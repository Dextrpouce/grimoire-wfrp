# Grimoire WFRP — Feuille de personnage Warhammer 4e

Application pour téléphone et tablette Android qui gère ton personnage de **Warhammer Fantasy Roleplay 4e édition** :

- **Aide** : bouton **?** en haut à droite, qui ouvre le guide du joueur (installation, connexion, modes de la fiche, chaque onglet, XP et Conseiller, magie, groupe, journal, hors ligne, questions fréquentes), avec des captures. Il est gardé sur l'appareil et se lit sans réseau ; « Retour à la fiche » revient à l'appli.
- **Fiche** : caractéristiques, mouvement, compétences (de base, groupées, avancées), talents.
- **Combat** : tout sur un écran. Barre fixe (Blessures, Avantage, Chance), attaques par arme avec valeur de test et dégâts calculés (« BF+4 » ou « +4 » pour un arc ; Tir précis ajoute son niveau aux armes à distance, Coups puissants au corps à corps), Esquive / Parade / Initiative, talents de combat, points d'armure, blessures critiques, Destin et Résilience. **Lanceur de dés** : difficulté, Avantage (+10 par point) ajouté automatiquement, réussite/échec, DR, critique ou maladresse, localisation (dés inversés) et dégâts (arme + DR), relance avec un point de Chance. Les dés sont dessinés selon leur forme, comme dans l’appli Dragonbane (d4 triangle, d6 carré, d8 losange, d10 cerf-volant, d12 pentagone, d20 hexagone ; le d100 en deux d10, dizaines dorées), avec un bruit de dés (créé par l’appli, marche hors ligne ; Menu ⋮ > Ambiance > Son des dés pour le couper). **Dés 3D** (Menu ⋮ > Ambiance > Dés 3D, activés par défaut) : les dés roulent et rebondissent sur tout l'écran, avec une vraie physique (d4, d6, d8, d10, d12, d20 ; le d100 en deux d10, dizaines dorées et unités rouges ; jusqu'à 6 dés à la fois), au test d100, à la relance avec la Chance, à l'initiative et dans « Autres dés ». Le résultat est tiré avant, comme avec les dés dessinés : les dés 3D tombent toujours sur la valeur tirée. Une fois arrêtés, ils sautent et volent jusqu'à leur case dans la fenêtre du jet, chiffre remis droit, et y restent en image à la place des dés dessinés. **Mes dés** (Menu ⋮ > Ambiance, à côté de « Essayer ») : chaque personnage choisit l'apparence de ses dés 3D, gardée dans sa fiche et donc sur tous ses appareils : jeux prêts à l'emploi (Classique, Os de Morr, Jade de Ghyran, Malepierre, Laiton nain, Verre de Sigmar, Sang de Khorne, Bois d'Athel Loren, Marbre de Tilée, Pierre de Karak), ou matière (lisse, marbre, bois, os, pierre, malepierre aux veines vertes lumineuses, métal, résine translucide, verre), couleur du dé et des chiffres, chiffres lumineux et dizaines du d100 d'une autre couleur, avec un aperçu qui tourne en direct. Les matières sont dessinées par l'appli (aucune image à télécharger). Toucher l'écran pendant le lancer passe à la fin. Si un dé reste appuyé sur un autre (« dé cassé »), l'appli le dit : on tape sur la table, elle tremble et les dés retombent à plat. Les bibliothèques (three.js et cannon-es, licences MIT dans `js/vendor`) sont dans l'appli et marchent hors ligne. Sans WebGL, ou si le système demande de réduire les animations, ce sont les dés dessinés qui roulent : ils ralentissent avant de s'arrêter, pour le suspense (le téléphone vibre au résultat ; pas d'animation si le système demande de réduire les animations, ni pour un jet saisi à la main). **Autres dés** : formule libre (1d6+1, 2d10, 1d100…) avec raccourcis, dont les potions de soins (1d6+1, supérieure 1d10+1) ; « Soigner » ajoute le résultat aux Blessures (sans dépasser le maximum).
- **Jets favoris** (cartes dans les onglets Combat et Magie) : le joueur règle les tests qu'il fait souvent : un nom (« Charger », « Résister à la peur »), la compétence ou la caractéristique, la difficulté et le bonus ou malus habituels, et un rappel facultatif. Chaque jet devient un bouton qui montre la valeur à atteindre et ouvre le lanceur déjà réglé (on peut encore tout changer avant de lancer). En Combat, l'Avantage s'ajoute tout seul ; en Magie, un jet de Langue (Magick) ou de Focalisation garde les objets en main et la focalisation. Crayon pour modifier ou supprimer. Chaque onglet a ses propres jets.
- **Sac** : richesses (CO/PA/SC avec rendu de monnaie), encombrement, armes (dégâts BF+X calculés), armures (portée/non portée), possessions : un objet dont le nom ou la note contient une formule (ex. « Potion de soins 1d6+1 ») a un bouton dé ; pour un soin, « Soigner » ajoute les Blessures et retire une potion du sac. **Effets d’objets et d’armes** (magiques ou non) : dans la fenêtre d’un objet ou d’une arme, ajoute des effets (« +10 Dex », « +20 Corps à corps », « +10 Focalisation ») : ils s’ajoutent partout (caractéristique et compétences qui en dépendent, compétence choisie, tests, lanceur de dés) tant que l’objet est **actif** (pastille dans la liste du Sac, à décocher quand il est rangé), que l’arme est **en main** (pastille à droite du nom de chaque arme dans l’onglet Combat, pour changer d’arme pendant le combat : les armes pas en main restent dans la liste en carte réduite (nom, attaque, dégâts), qu’on ouvre comme un tiroir pour consulter le détail, les badges d’une arme — atouts, effets, rappels — se suivent sur une ligne, la **Parade** se fait avec la meilleure arme de corps à corps en main, sinon à mains nues, et le **bouclier** ne compte que s’il est en main) ou que l’armure est **portée** (sa pastille dans le Sac : « +10 Intimidation », « −10 Discrétion »). Exception pour une arme : ses effets sur CC, CT, Corps à corps ou Projectiles ne valent que pour ses propres jets (une épée +5 CC n’aide qu’à attaquer et parer avec elle) ; ils s’affichent sur sa carte au Combat (« +5 arme »). Bouton **🛡️ Bouclier** (Sac > Armes) : arme du groupe Parade prête à l’emploi (BF+2, Bouclier 2, Défensive), pour parer et frapper. Un objet se marque magique avec la case « Objet magique » ; une arme, avec son atout « Magique » (🪄 dans les listes). « Corps à corps » vaut pour toutes ses spécialisations, « Corps à corps (Escrime) » seulement pour elle. La Fiche signale ces bonus avec la bourse de l’onglet Sac. La fenêtre d'une arme n'a plus de champ « Autres atouts / défauts » : à l'ouverture, ce qui y était écrit est repris (« +10 Focalisation », « +20 Escalade » deviennent des effets, le reste un rappel). Un champ « Autres effets » (un par ligne) note ce qui ne se calcule pas (« Brille comme une torche ») : affiché en rappel dans le Sac, sur la carte de l’arme au Combat et sous le résultat d’un jet avec l’arme.
- **Progrès** : XP actuelle/dépensée/totale, carrière et conditions pour terminer l'échelon, changement d'échelon (100 XP) ou de carrière (100/200 XP), **historique de l'XP** avec annulation.
- **Trophées** (carte dans l'onglet Progrès, bouton « Voir la vitrine ») : une quarantaine de succès en bronze, argent et or qui se débloquent en jouant : dés (première réussite critique « Faveur de Ranald », première maladresse, +6 DR, relance avec la Chance qui sauve le jet…), combat (première attaque réussie, tomber à 0 Blessure, 3 blessures critiques en même temps, dépenser Détermination ou Destin), magie (premier sort, incantation critique, incident majeur, 8 sorts connus ; seulement pour les lanceurs de sorts et les prêtres), progrès (échelons, carrières, 1 000 / 3 000 / 6 000 XP, 10 talents, une caractéristique à 60), sac (10 CO, 20 objets) et journal (séances, PNJ rencontrés et morts, lieux). Des **trophées secrets** restent cachés (« ??? » et un indice) jusqu'à ce qu'on les gagne. Au déblocage, un médaillon tombe en tournant au centre de l'écran avec un carillon (créé par l'appli, coupé avec le son des dés ; sans animation si le système demande de réduire les animations) ; il attend que la fenêtre du jet soit fermée et que l'effet « level up » soit fini. La vitrine montre chaque trophée (rang, condition, barre de progression, date et séance du journal où il a été obtenu) et les **statistiques** du personnage (tests lancés, taux de réussite, meilleurs DR, critiques, maladresses, attaques réussies, sorts lancés…). Les trophées sont gardés dans la fiche, donc sur tous ses appareils. À la première ouverture, ceux qui se lisent dans la fiche (XP, carrières, sorts, journal…) sont attribués sans animation ; ceux des dés et du combat comptent à partir de ce jour-là.
  - **Trophées de séance** : une séance va jusqu'à 6 h du matin (une partie qui finit après minuit compte pour la veille). Cinq trophées se gagnent dans une même séance : 3 réussites critiques (« Main brûlante »), 30 tests, 10 attaques réussies, 6 sorts lancés, et deux secrets (3 maladresses, deux fois à 0 Blessure).
- **Arène du groupe** (carte en haut de l'onglet Groupe) : chaque personnage ouvert sur un appareil du groupe envoie un résumé de ses stats et de ses trophées, au plus toutes les 15 secondes pendant qu'on joue (sans ligne dans l'historique, et gardé en attente si on est hors ligne). Trois volets :
  - **Tournants** : 8 trophées qu'un seul personnage détient à la fois, celui qui fait le mieux du groupe : le Chat noir (le plus de maladresses), le Trèfle de Ranald (le plus de réussites critiques), la Pelle de Morr (le plus souvent à 0 Blessure), le Bâton foudroyé (le plus d'incidents majeurs), la Couronne du tireur (record de DR), la Bourse d'or (le plus riche), le Laurier de Sigmar (le plus d'XP), la Grande Coupe (le plus de trophées). En cas d'égalité, le premier à avoir atteint ce nombre le garde : il faut le dépasser pour le lui prendre. Quand on en reçoit un, le médaillon s'annonce (« Repris à Gwen ») ; quand on nous le prend, un message le dit.
  - **Séance** : pour chaque séance (nommée d'après la séance du journal du même jour), les distinctions du meilleur de la table : Main de Ranald (critiques), Chat noir (maladresses), Boucher d'Altdorf (attaques réussies), Tisse-Vents (sorts), Coup de maître (meilleur DR), Favori des dieux (taux de réussite, sur 10 tests au moins), Veinard (jets sauvés par la Chance), Souffre-douleur (à 0 Blessure), Lance-dés (tests). En cas d'égalité, tous la reçoivent. Un tableau donne les chiffres de chacun. À la première ouverture après la séance, les distinctions gagnées s'annoncent.
  - **Classements** depuis le début : trophées, XP, critiques, maladresses, taux de réussite (sur 30 tests au moins), meilleurs DR, attaques réussies, sorts, tests, distinctions de séance. L'administrateur du groupe peut retirer un personnage de l'arène (il revient s'il est rouvert).
  - **Comparer** : un tableau avec une ligne par trophée et une colonne par personnage (le sien d'abord), filtrable : tous, les différences, ce qui me manque. Toucher un trophée montre qui l'a et depuis quand (le premier à l'avoir eu en tête) ; toucher un joueur ouvre sa vitrine, comparée à la sienne (trophées en commun, ceux qu'il est seul à avoir, ceux que toi seul as) avec ses statistiques.
  Toucher une ligne ouvre le détail : pour un trophée tournant, le classement de tout le groupe (valeur, date où elle a été atteinte, écart avec le détenteur ou égalité) ; pour une distinction de séance, le classement de la séance et les chiffres de chacun ce soir-là ; dans les Classements, la vitrine du joueur comparée à la sienne.
  **Ex æquo** : partout, deux valeurs égales partagent la même place (deux 🥇, puis 🥉) avec l'étiquette « ex æquo ». Pour une distinction de séance, tous les ex æquo la reçoivent. Pour un trophée tournant, celui qui a atteint ce nombre en premier le garde : la carte affiche « ex æquo avec … » et le classement dit qui l'a atteint en premier.
  La vitrine du personnage montre aussi ses trophées tournants et ses distinctions de séance.
- **Mode progression** (bouton ★ XP en haut) : des boutons **+** apparaissent à côté des caractéristiques, compétences et talents **seulement si tu as assez d'XP**. Les boutons dorés suivent ta carrière (coût normal), les rosés sont hors carrière (coût ×2, seulement avec l'accord du MJ). Coût des talents selon les **règles de la table** (par défaut) : 200 XP + 100 XP par niveau déjà pris (200, 300, 400…) ; ou selon le livre (100, 200, 300…), au choix dans l’onglet Groupe (carte Règles, par l’administrateur du groupe). Les talents des échelons précédents de la carrière restent au prix normal ; le Progrès les liste sous ceux de l'échelon actuel. Règles de la table : en arrivant à un échelon (y compris l'échelon 1 d'une nouvelle carrière), un **talent offert** est à choisir dans le Progrès (bouton « 🎁 Prendre »), parmi les talents de cet échelon ou d'un échelon plus bas ; il est noté à 0 XP dans l'historique et s'annule comme un achat. Le **Conseiller XP** (Progrès, en mode progression) suit ces règles : il propose ton talent offert en premier (le talent de l'échelon s'il te manque, sinon le meilleur talent de carrière, échelons précédents compris), un sort du grimoire à apprendre tant qu'il reste de la place, puis un niveau de Magie des Arcanes une fois le plafond de sorts atteint.
- **Classes et carrières** : choix de la classe (Guerriers, Roublards…), carrières proposées selon la classe, et **bibliothèque de carrières partagée** : un schéma saisi une fois par un joueur est réutilisable par tout le groupe.
- **Bibliothèque de talents** : importe un fichier de talents (Menu ⋮ > Importer) ; à l'ajout d'un talent, la description se remplit seule, et le maximum (ex. « Bonus de I ») est calculé et respecté en mode progression.
- **Biblio** : onglet regroupant les bibliothèques partagées (carrières, talents, sorts) avec recherche. Un sort ajouté depuis la bibliothèque arrive dans le Carnet avec sa portée et sa durée calculées pour ton personnage (ex. « FM mètres (= 42) »).
- **Magie** (seulement pour les lanceurs de sorts et les prêtres) : Langue (Magick), Focalisation, Prière, FM/BFM, Péché ; compteur de focalisation qui réduit le NI ; sorts et prières en cartes avec un bouton Lancer / Prier. **Grimoire** : un sort peut être « dans le grimoire » (noté, pas encore appris : se lance avec un NI doublé) ou « appris ». En mode progression, « Apprendre » débite l'XP. Deux façons de compter, au choix dans l’onglet Groupe (carte Règles, par l’administrateur du groupe) : **règles de la table** (par défaut) : 100 XP par sort des Arcanes ou du domaine, au plus **BInt sorts par niveau de Magie des Arcanes**, tous vents confondus (BInt 4, talent niveau 2 : 8 sorts) ; une fois le plafond atteint, il faut monter le talent ; un sort appris ne s'oublie pas (la suppression demande confirmation) ; un humain n'a que le vent choisi avec le talent, un **Haut Elfe a tous les vents** avec un seul talent. **Règles du livre** (v4) : 100 XP, et ce coût s'ajoute une fois de plus chaque fois que le personnage a appris autant de sorts que son Bonus de FM (BFM 3 : 100, 100, 100, puis 200…), sans plafond. Les sorts mineurs restent à 50 XP selon le livre. L'achat s'annule depuis l'historique de l'XP. Un avertissement apparaît s'il manque le talent (Magie mineure, Magie des Arcanes) ou si le sort est hors du domaine choisi. En mode libre, ou à l'ajout d'un sort, on peut le marquer « déjà appris » sans dépenser d'XP (sorts offerts par un talent ou par le MJ). Les prières ne passent pas par le grimoire. Les sorts des fiches existantes restent appris. Un sort du grimoire peut quand même être lancé (en lisant le grimoire), avec un **NI doublé** (NI 4 → 8). **En lançant un sort** : le NI est le premier nombre écrit (« 8 (4) » = 8) ; résultat avec les DR en trop à dépenser ; **incantation critique** sur un double réussi (effets au choix, et incident mineur sans *Diction instinctive*) ; **incident** sur une maladresse (sort ou focalisation), avec un bouton pour le tirer et « +1 Corruption ». Les effets chiffrés sont devinés dans le texte du sort et modifiables dans sa fenêtre : **projectile magique** (dégâts = bonus du sort + BFM + DR, avec la localisation), **soin** (« Soigne 1d10 Blessures » : bouton pour lancer le soin et l'appliquer sur soi), **PA** (« +1 PA »). Un sort qui dure peut rester **actif** : compte à rebours en rounds (« Fin du round »), et ses PA s'ajoutent aux points d'armure du Combat. Un objet ou une arme avec un effet « +10 Focalisation » ou « +10 Langue (Magick) » s'ajoute aux tests tant qu'il est coché « en main » (case dans l'onglet Magie ou pastille dans le Sac). Tables d'incidents : importe un fichier (Menu ⋮ > Importer) au format `{ "format": "whfrp4-miscasts", "minor": [{ "min": 1, "max": 5, "name": "…", "desc": "…", "corruption": 1 }], "major": [...] }` ; elles restent sur l'appareil. Sans table, l'appli donne le numéro de ligne à lire dans le livre. **Sorts et bibliothèque** : un sort de fiche est une copie, faite à l'ajout. À l'import d'un personnage, chaque sort présent dans la bibliothèque (même nom, aux accents, majuscules, article ou ponctuation près : « Lance d'ambre » = « La lance d'Ambre ») reprend ses données (NI, portée, cible, durée, texte) ; seul son statut appris / dans le grimoire est gardé. Les autres restent tels quels. Sur une fiche existante, le bouton « Reprendre de la bibliothèque » apparaît sous un sort dont les données diffèrent, et montre ce qui change avant de remplacer.
- **Carnet** : identité, carrière, ambitions, groupe, psychologie, corruption et mutations, notes, réglage de l'onglet Magie.
- **Groupe** : caisse, dettes, matériel commun, ventes, objets de quête et personnel partagés entre les joueurs, avec l'historique des modifications. Carte **Règles** (règles de la table ou du livre) : dans un groupe, seul son **administrateur** la change et elle vaut pour tous les personnages (administrateur : le créateur du groupe ; pour les groupes créés avant la v93, Samuel Rossier s'il en fait partie, sinon le premier membre) ; sans groupe, le choix est fait sur l'appareil.
- **Journal de campagne** (repris de l'appli Dragonbane) : une page par séance (résumé, PNJ rencontrés, lieux visités, butin, pistes à suivre, croquis au stylet), fiches des PNJ et des lieux (image, attitude, mort, où les trouver), carte de la campagne avec épingles, notes secrètes. Personnel dans la fiche, ou **partagé avec le groupe** (onglet Groupe).
  - **Fait pour jouer sans réseau** : tout s'enregistre sur l'appareil et part tout seul au retour du réseau (bandeau « en attente d'envoi »). Si deux joueurs modifient le même texte pendant ce temps, les deux versions sont gardées. À la connexion, toutes les images, croquis et la carte du groupe sont copiés sur l'appareil (« Hors ligne : tout le journal est sur cet appareil ») : ouvre l'appli une fois avec du réseau avant la partie.
  - Images, croquis et carte du groupe sont rangés dans `groups/{code}/media` : c'est la même règle Firestore « media » que pour Dragonbane (même projet Firebase), rien à ajouter si elle est déjà publiée. Sinon, ajoute dans les règles : `match /groups/{id}/media/{mid} { allow read, write: if request.auth != null && request.auth.uid in get(/databases/$(database)/documents/groups/$(id)).data.members; }`
- Plusieurs personnages, export/import en fichier JSON.

Tout est enregistré **sur l'appareil**, donc l'appli fonctionne **sans internet**. Dès que le réseau revient, les modifications sont envoyées en ligne automatiquement.

## Coût : 0 €, sans serveur

| Besoin | Solution gratuite |
|---|---|
| Héberger l'appli | **GitHub Pages** (gratuit) |
| Sauvegarde en ligne et synchro entre appareils | **Firebase** de Google, offre « Spark » (gratuite, **sans carte bancaire**) |

Tu n'as rien à faire tourner chez toi. Les limites gratuites de Firebase (50 000 lectures et 20 000 écritures par jour) sont des centaines de fois au-dessus de l'usage d'un joueur.

> Sans l'étape 2, l'appli marche quand même entièrement, mais seulement sur un appareil, sans sauvegarde en ligne.

---

## Étape 1 — Mettre l'appli en ligne (GitHub Pages, ~10 min)

1. Crée un compte gratuit sur <https://github.com>.
2. En haut à droite : **+** > **New repository**. Nom : `grimoire-wfrp`. Coche **Public**. Clique **Create repository**.
3. Clique **uploading an existing file**, puis glisse **tout le contenu du dossier** (`index.html`, `manifest.webmanifest`, `sw.js`, et les dossiers `css`, `js`, `icons`). Tu n'as pas besoin du PDF. Clique **Commit changes**.
4. Va dans **Settings** > **Pages**. Dans « Branch », choisis `main` et `/ (root)`, puis **Save**.
5. Après une minute, ton appli est en ligne à l'adresse `https://TON-PSEUDO.github.io/grimoire-wfrp/`.

## Étape 2 — Activer la sauvegarde en ligne (Firebase, ~10 min)

1. Va sur <https://console.firebase.google.com> avec ton compte Google. Clique **Créer un projet**, nomme-le (ex. `grimoire-wfrp`). Tu peux désactiver Google Analytics.
2. **Connexion Google** : menu de gauche **Créer** > **Authentication** > **Commencer** > onglet **Méthode de connexion** > **Google** > **Activer** > **Enregistrer**. Pour permettre aussi la création de compte par e-mail : **Ajouter un fournisseur** > **Adresse e-mail/Mot de passe** > **Activer** > **Enregistrer**.
3. **Autoriser ton site** : toujours dans Authentication, onglet **Paramètres** > **Domaines autorisés** > **Ajouter un domaine** : `TON-PSEUDO.github.io`.
4. **Base de données** : **Créer** > **Firestore Database** > **Créer une base de données**. Choisis un emplacement en Europe (ex. `europe-west`), puis le **mode production**.
5. Onglet **Règles** de Firestore. Remplace tout par ce bloc, puis clique **Publier**. Ces règles garantissent que toi seul peux lire et modifier tes personnages.

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
       match /talents/{id} {
         allow read: if request.auth != null;
         allow create: if request.auth != null && request.resource.data.authorUid == request.auth.uid;
         allow update: if request.auth != null && resource.data.authorUid == request.auth.uid && request.resource.data.authorUid == request.auth.uid;
         allow delete: if request.auth != null && resource.data.authorUid == request.auth.uid;
       }
       match /spells/{id} {
         allow read: if request.auth != null;
         allow create: if request.auth != null && request.resource.data.authorUid == request.auth.uid;
         allow update: if request.auth != null && resource.data.authorUid == request.auth.uid && request.resource.data.authorUid == request.auth.uid;
         allow delete: if request.auth != null && resource.data.authorUid == request.auth.uid;
       }
       match /careers/{id} {
         allow read: if request.auth != null;
         allow create: if request.auth != null && request.resource.data.authorUid == request.auth.uid;
         allow update: if request.auth != null && resource.data.authorUid == request.auth.uid && request.resource.data.authorUid == request.auth.uid;
         allow delete: if request.auth != null && resource.data.authorUid == request.auth.uid;
       }
     }
   }
   ```

6. **Récupérer la configuration** : roue dentée ⚙ > **Paramètres du projet** > en bas, « Vos applications » > icône **`</>`** (Web). Donne un nom, ne coche pas Hosting, puis **Enregistrer l'application**. Copie le bloc `const firebaseConfig = { ... }`.
7. Colle-le dans l'appli (déjà fait pour ce projet : voir `js/config.js`) :
   - **Simple** : dans l'appli, menu **⋮** > « Configuration Firebase » > colle le bloc > **Se connecter / créer un compte**. C'est à refaire une fois sur chaque appareil.
   - **Définitif** : sur GitHub, ouvre `js/config.js`, clique le crayon ✏ et remplis les valeurs. Plus besoin de rien coller sur tes appareils.

> Ces valeurs (apiKey, etc.) ne sont **pas des secrets** : elles servent juste à identifier ton projet. Ce sont les règles de l'étape 5 qui protègent tes données.

## Étape 3 — Installer sur Android

1. Ouvre `https://TON-PSEUDO.github.io/grimoire-wfrp/` dans **Chrome**.
2. Menu **⋮** de Chrome > **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
3. L'icône (écusson rouge et marteau doré) apparaît sur ton écran d'accueil. L'appli s'ouvre en plein écran, comme une appli normale.
4. Touche le **nuage** en haut, puis connecte-toi avec Google, ou crée un compte avec ton e-mail et un mot de passe (pratique sans compte Google, sur iPad…). Tu restes connecté ensuite.

Fais pareil sur la tablette : tes personnages s'y retrouvent automatiquement.

## Le nuage en haut de l'écran

| Pastille | Signification |
|---|---|
| 🟢 verte | Tout est synchronisé |
| 🟡 jaune | Modifications enregistrées sur l'appareil, en attente d'envoi (par exemple hors ligne) |
| 🔴 rouge | Connexion à refaire ou erreur : touche le nuage |
| ⚪ grise | Sauvegarde en ligne non configurée |

Si tu modifies le même personnage sur deux appareils sans réseau, c'est la version modifiée **en dernier** qui gagne.

## Premiers pas

1. **Carnet** : nom, race (le mouvement et le calcul des Blessures en dépendent).
2. **Fiche** : touche chaque caractéristique pour saisir sa valeur initiale et ses augmentations déjà acquises. Fais pareil pour les compétences.
3. **Progrès** > **Renseigner ma carrière** : choisis la classe, puis la carrière dans la liste proposée. Si un camarade a déjà saisi ce schéma, touche **Charger ce schéma**. Sinon, recopie depuis ton livre les caractéristiques, compétences et talents de chaque échelon, et laisse cochée la case « bibliothèque » pour en faire profiter le groupe. C'est ce schéma qui indique à l'appli ce qui coûte le prix normal ou double.
4. En fin de séance : **Progrès** > **Gagner de l'XP**, puis active le **mode progression** et dépense tes points avec les boutons **+**.
5. Une erreur ? Le bouton ↶ de l'historique annule la dernière opération et rembourse l'XP.

## Règles appliquées (4e édition)

- **Caractéristiques**, coût par augmentation selon le nombre déjà pris : 25 (1–5), 30 (6–10), 40, 50, 70, 90, 120, 150, 190, 230, 280, 330, 390, 450, 520.
- **Compétences** : 10, 15, 20, 30, 40, 60, 80, 110, 140, 180, 220, 270, 320, 380, 440.
- **Talents** : 100 XP × (nombre de fois déjà pris + 1).
- **Hors carrière** : coût doublé.
- **Terminer un échelon** : toutes les caractéristiques de la carrière à 5 × échelon augmentations, 8 compétences de carrière à 5 × échelon, et 1 talent de l'échelon.
- **Échelon suivant** : 100 XP (échelon terminé). **Changer de carrière** : 100 XP si l'échelon est terminé, sinon 200 XP.

## Mettre à jour l'appli plus tard

Remplace les fichiers sur GitHub (Add file > Upload files). Les appareils récupèrent la nouvelle version à la prochaine ouverture avec du réseau. Tes personnages ne sont pas touchés.

## Tester sur ton PC

```bash
python -m http.server 8765
```

Puis ouvre <http://localhost:8765>. `localhost` est autorisé par défaut dans Firebase.

## Crédits

- Silhouette des points d'armure : gravure d'Eugène Viollet-le-Duc (*Dictionnaire raisonné du mobilier français*, 1874, domaine public), via [Old Book Illustrations](https://www.oldbookillustrations.com/illustrations/franc-archer/), passée en sépia.
