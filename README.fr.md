<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/banner-dark.png">
  <img src="docs/banner-light.png" width="100%" alt="daVinci : des pages web conformes aux guides de design d’Apple, Google, Microsoft et IBM, vérifiées jusqu’à zéro erreur">
</picture>

<h1 align="center">daVinci UI</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/davinci-ui-agent"><img src="https://img.shields.io/npm/v/davinci-ui-agent" alt="version npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/davinci-ui-agent" alt="licence MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <b>Français</b> |
  <a href="README.es.md">Español</a>
</p>

<p align="center"><b>Votre agent de code crée des interfaces conformes aux règles de design : il s’appuie sur les guides publiés par Apple, Google, Microsoft et IBM, vérifie le résultat dans un vrai navigateur et corrige jusqu’à ce que la vérification ne signale plus aucune erreur.</b></p>

<img src="docs/four-systems.png" width="100%" alt="La même page de réservation de vols en quatre versions, selon Apple Human Interface Guidelines, Google Material Design 3, Microsoft Fluent 2 et IBM Carbon. Les vols et les prix sont identiques ; la navigation, la densité, les angles et les états sélectionnés changent">

Une même page de réservation fictive, réalisée quatre fois avec les guides inclus dans daVinci. Aucune version ne présente d’erreur à la vérification de daVinci, sur trois largeurs, en thème clair et sombre. Les captures ont été faites sur un Mac : la page Fluent s’affiche donc avec une police système au lieu de Segoe UI. [Voir les pages ou les vérifier vous-même](docs/four-systems/README.md).

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/before-after.png">
  <img src="docs/check.gif" width="100%" alt="daVinci vérifie deux fois la même page de commandes. Avant : 26 sur 100 et 40 erreurs, la navigation, les cartes et le tableau sortent de l’écran du téléphone. Après : 100 sur 100 et 0 erreur, chaque commande est lisible">
</picture>

D’abord une page d’exemple contenant volontairement des défauts courants, puis la même page refaite avec IBM Carbon. C’est la vraie sortie de daVinci, abrégée. Les chiffres couvrent trois largeurs, en thème clair et sombre, et les cadres rouges sont des erreurs trouvées sur téléphone. [Essayez vous-même](docs/example/README.md).

## Vérifier n'importe quelle page

```bash
npx davinci-ui-agent check your-site.com
```

La commande ouvre la page aux largeurs ordinateur, tablette et téléphone, puis donne une note sur 100, les corrections à faire et des captures où les défauts sont encadrés en rouge. Ni `DESIGN.md`, ni compte, ni modèle d'IA. Par défaut, une taille de texte, un espacement ou un arrondi n'est signalé que si aucun des quatre systèmes ne l'utilise. Ajoutez `--system apple`, `material`, `fluent` ou `carbon` pour n'en prendre qu'un comme référence.

`localhost:3000` et les fichiers HTML fonctionnent aussi, et suivent le `DESIGN.md` de votre projet s'il existe. Le rapport et les captures vont dans `davinci-check/`. La note couvre ce qu'un script peut mesurer, pas la qualité du design. Toutes les options : `npx davinci-ui-agent check --help`. Cette commande demande Node.js 20 ou version ultérieure, ainsi que Chrome, Edge ou le Chromium de Playwright.

## Installation

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

```bash
npx davinci-ui-agent
```

Demandez ensuite une page :

```
Demande à davinci de créer une page de liste des commandes. Le support y cherche des centaines de commandes par jour
```

Pour une version plus ancienne, un seul projet, claude.ai ou le skill seul, voir [Autres modes d’installation](#autres-modes-dinstallation).

## Vérification automatique dans Claude Code

Désactivée par défaut. Pour l’activer, exécutez cette commande dans le dossier de votre projet :

```bash
npx davinci-ui-agent auto on
```

Quand Claude Code modifie une page, y compris via une commande Bash, daVinci l’ouvre avant que Claude ne termine et lui renvoie les erreurs à corriger, trois fois au plus par demande. Une erreur laissée volontairement n’est pas signalée de nouveau. La vérification porte sur les fichiers HTML modifiés et sur ceux qui chargent un style ou un script modifié. Si un serveur de développement génère vos pages, indiquez son adresse : `npx davinci-ui-agent auto on --url localhost:3000`.

Chaque vérification prend quelques secondes, et la correction des erreurs consomme des tokens supplémentaires. Pour la désactiver : `npx davinci-ui-agent auto off`. Après une mise à jour de daVinci, relancez `auto on` pour utiliser la nouvelle version.

## Ce qu’il fait

- **Il choisit un système de design et le consigne.** Apple HIG, Material 3, Fluent 2 ou IBM Carbon, selon votre produit. Les règles vont dans le fichier `DESIGN.md` de votre projet, et les pages suivantes les respectent aussi. Le mouvement suit les mêmes règles : chaque système définit trois durées, et daVinci fournit des recommandations pour les animations d’entrée, les effets de défilement et la réduction des mouvements. Pour les besoins de marque au-delà des quatre systèmes, des options documentées couvrent les polices de marque, la palette encre de Flexoki et Fluent Emoji.
- **Il vérifie la page affichée.** Il l’ouvre aux largeurs ordinateur, tablette et téléphone et cherche les débordements, les chevauchements, les défauts d’alignement, les contrastes trop faibles, les zones tactiles trop petites, les textes qui n’apparaissent jamais, les boutons qui grossissent au survol et décalent le reste, les transitions qui animent la mise en page et d’autres défauts du même genre. Il signale aussi les tics des pages générées, comme les textes en dégradé, sans baisser la note.
- **Il corrige, puis vérifie de nouveau.** Il continue jusqu’à ce qu’il n’y ait plus d’erreurs. S’il est bloqué, il s’arrête et vous dit ce qui reste.

![Une page d’exemple de suivi de camions aux largeurs ordinateur, tablette et téléphone](docs/three-widths.png)

## Autres modes d’installation

**Claude Code**

Avec une version plus ancienne, procédez en deux étapes : `/plugin marketplace add Leo1968/daVinci-ui`, puis `/plugin install davinci-ui@leo1968`.

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

Vous pouvez aussi le télécharger d’abord : `git clone https://github.com/Leo1968/daVinci-ui`, puis `node daVinci-ui/install.mjs`. Le programme détecte les outils présents sur votre machine et configure chacun d’eux. Utilisez `--dry-run` pour voir quels fichiers seraient écrits, `--project .` pour l’installer dans un seul projet et `--tool codex,muse` pour choisir les outils.

L’agent s’appelle `davinci` dans tous les outils. Dans Kimi Code, vous pouvez aussi le lancer avec `kimi --agent davinci`.

**Le skill seul, avec skills.sh**

```bash
npx skills add Leo1968/daVinci-ui
```

Fonctionne avec tous les outils pris en charge par la commande `skills`. Elle installe le skill de conception et de vérification, mais pas l’agent davinci.

**DeepSeek, GLM et autres modèles**

Ce sont des modèles, pas des outils. Connectez-en un à l’un des outils ci-dessus, par exemple Claude Code, en suivant les instructions du fournisseur du modèle, puis installez daVinci dans cet outil.

**claude.ai**

Sur la page des plugins, choisissez « Add », puis « Add marketplace », saisissez `Leo1968/daVinci-ui` et ajoutez daVinci UI. Le chat web ne charge que le skill, pas l’agent. Cowork et Claude Code chargent les deux.

## Utilisation

```
Demande à davinci de créer une page de liste des commandes. Le support y cherche des centaines de commandes par jour
Demande à davinci de vérifier toutes les pages de http://localhost:3000. Liste les problèmes sans modifier le code
Demande à davinci de définir un système de design pour ce projet, couleur de marque #0b6e4f
```

## Prérequis

- Node.js 18 ou version ultérieure. La vérification des pages demande Node.js 20 ou version ultérieure.
- Playwright, pour les vérifications par capture d’écran. S’il est absent, le script affiche la commande qui l’installe dans votre projet.
- Un modèle qui accepte les images, pour l’étape où daVinci examine les captures d’écran. Avec un modèle limité au texte, les vérifications automatiques fonctionnent quand même.
- Les vérifications automatiques ne fonctionnent que sur les pages web. Une application native peut utiliser les règles de design, mais vous devez fournir les captures d’écran.

**Langue :** daVinci répond dans votre langue. Les messages des scripts et `DESIGN.md` existent en anglais (par défaut) et en chinois (`--lang zh`). Pour les autres langues, l’agent a pour consigne de traduire le texte de `DESIGN.md`.

## Ce qu’il lit, écrit et exécute

- **À l’installation :** il copie les fichiers du skill et de l’agent dans les dossiers de configuration des outils choisis. Il supprime aussi ses propres fichiers d’agent des versions 1.3.0 et antérieures, nommés `daVinci`. Il ne modifie aucun autre fichier et ignore un outil qui possède déjà un autre agent du même nom.
- **À l’utilisation :** il crée `DESIGN.md` et `design/` dans votre projet, ajoute un bloc de règles balisé à `AGENTS.md` et `CLAUDE.md`, ainsi qu’une ligne à `.gitignore`. Il n’écrase pas un `DESIGN.md` existant.
- **Avec la vérification automatique :** il ajoute des hooks à `.claude/settings.local.json` dans ce projet et garde une copie du programme de vérification (environ 14 Mo) dans `~/.claude/davinci-ui/`. Dans un projet Git, il ajoute aussi ce fichier de réglages à `.git/info/exclude`, pour éviter de le valider par erreur. `auto off` supprime les hooks et cette ligne, ainsi que la copie si aucun autre projet ne l’utilise.
- **Exécution :** il ouvre les pages indiquées dans un navigateur sur votre machine et prend des captures d’écran, que les scripts enregistrent uniquement sur votre machine.
- **Réseau :** les scripts ne collectent aucune donnée et n’envoient rien à aucun serveur. Ils n’ouvrent que les pages demandées.

## Désinstallation

Exécutez `npx davinci-ui-agent --uninstall`. Dans Claude Code, utilisez `/plugin uninstall davinci-ui@leo1968`. Si vous avez activé la vérification automatique, exécutez d’abord `npx davinci-ui-agent auto off` dans chacun de ces projets. Les fichiers `DESIGN.md` et `design/` de vos projets sont conservés.

## Maintenance

Pour signaler un problème ou proposer une modification, voir [CONTRIBUTING.md](CONTRIBUTING.md) (en anglais).

- Pour changer le comportement de l’agent, modifiez `templates/davinci.md` et exécutez `node build.mjs`.
- Pour changer les valeurs de design, modifiez `skills/frontend-ui-design-system/assets/presets/`, puis exécutez `node skills/frontend-ui-design-system/scripts/selftest.mjs`.
- Pour publier une nouvelle version, augmentez `version` dans `plugin.json` et dans `package.json`. Sinon, les utilisateurs existants ne recevront pas la mise à jour. Exécutez ensuite `npm publish`, car `npx davinci-ui-agent` installe la version publiée sur npm.

## Licence

MIT. Les sources et licences des valeurs tierces figurent dans [NOTICE.md](NOTICE.md). Ce projet n’est affilié ni à Apple, ni à Google, ni à Microsoft, ni à IBM.
