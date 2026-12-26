# daVinci UI

[English](README.md) | [简体中文](README.zh.md) | [日本語](README.ja.md) | **Français** | [Español](README.es.md)

daVinci est un agent qui conçoit des interfaces et les vérifie. Il choisit pour votre produit l’un des quatre systèmes de design publics (Apple HIG, Material 3, Fluent 2 ou IBM Carbon), le consigne dans le fichier `DESIGN.md` de votre projet et s’en sert pour développer. Il affiche ensuite la page dans un vrai navigateur, aux largeurs ordinateur, tablette et téléphone, repère les débordements, les chevauchements, les défauts d’alignement ou les contrastes trop faibles, puis les corrige.

![Une page d’exemple de suivi de camions aux largeurs ordinateur, tablette et téléphone](docs/three-widths.png)

## Installation

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

Avec une version plus ancienne, procédez en deux étapes : `/plugin marketplace add Leo1968/daVinci-ui`, puis `/plugin install davinci-ui@leo1968`.

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

```bash
npx github:Leo1968/daVinci-ui
```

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

- Node.js 18 ou version ultérieure.
- Playwright, pour les vérifications par capture d’écran. S’il est absent, le script affiche la commande qui l’installe dans votre projet.
- Un modèle qui accepte les images, pour l’étape où daVinci examine les captures d’écran. Avec un modèle limité au texte, les vérifications automatiques fonctionnent quand même.
- Les vérifications automatiques ne fonctionnent que sur les pages web. Une application native peut utiliser les règles de design, mais vous devez fournir les captures d’écran.

**Langue :** daVinci répond dans votre langue. Les messages des scripts et `DESIGN.md` existent en anglais (par défaut) et en chinois (`--lang zh`). Pour les autres langues, l’agent a pour consigne de traduire le texte de `DESIGN.md`.

## Ce qu’il lit, écrit et exécute

- **À l’installation :** il copie les fichiers du skill et de l’agent dans les dossiers de configuration des outils choisis. Il supprime aussi ses propres fichiers d’agent des versions 1.3.0 et antérieures, nommés `daVinci`. Il ne modifie aucun autre fichier et ignore un outil qui possède déjà un autre agent du même nom.
- **À l’utilisation :** il crée `DESIGN.md` et `design/` dans votre projet, ajoute un bloc de règles balisé à `AGENTS.md` et `CLAUDE.md`, ainsi qu’une ligne à `.gitignore`. Il n’écrase pas un `DESIGN.md` existant.
- **Exécution :** il ouvre les pages indiquées dans un navigateur sur votre machine et prend des captures d’écran, que les scripts enregistrent uniquement sur votre machine.
- **Réseau :** les scripts ne collectent aucune donnée et n’envoient rien à aucun serveur. Ils n’ouvrent que les pages demandées.

## Désinstallation

Exécutez `npx github:Leo1968/daVinci-ui --uninstall`. Dans Claude Code, utilisez `/plugin uninstall davinci-ui@leo1968`. Les fichiers `DESIGN.md` et `design/` de vos projets sont conservés.

## Maintenance

- Pour changer le comportement de l’agent, modifiez `templates/davinci.md` et exécutez `node build.mjs`.
- Pour changer les valeurs de design, modifiez `skills/frontend-ui-design-system/assets/presets/`, puis exécutez `node skills/frontend-ui-design-system/scripts/selftest.mjs`.
- Pour publier une nouvelle version, augmentez `version` dans `plugin.json` et dans `package.json`. Sinon, les utilisateurs existants ne recevront pas la mise à jour.

## Licence

MIT. Les sources et licences des valeurs tierces figurent dans [NOTICE.md](NOTICE.md). Ce projet n’est affilié ni à Apple, ni à Google, ni à Microsoft, ni à IBM.
