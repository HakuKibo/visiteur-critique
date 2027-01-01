# Guide d'installation, à suivre par Claude

Tu installes ce dépôt pour quelqu'un qui n'est pas forcément à l'aise avec un terminal. Parle simplement, une étape à la fois, et fais les commandes toi-même.

## Règles

- Vérifie avant d'installer. Ce qui est déjà là et assez récent reste tel quel.
- Avant d'installer un logiciel sur l'ordinateur, dis lequel et pourquoi, puis attends l'accord. Un seul accord suffit pour toute la liste.
- Utilise seulement les sources officielles citées ici. Pas de script trouvé ailleurs.
- Ne demande jamais un mot de passe ou un jeton dans la conversation. La connexion se fait dans la fenêtre du navigateur ou du système.
- Ne désinstalle rien et ne remplace pas une version de Node.js déjà utilisée : si elle est trop ancienne, explique et demande.

## 1. Regarder ce qui manque

Repère le système, puis lance `git --version`, `node --version` et `npm --version`.

Il faut Git, et Node.js 22, 24 ou 26. Le navigateur de test demande Windows 11, macOS 14, Debian 12 ou Ubuntu 22.04 au minimum.

## 2. Installer ce qui manque

| Système | Git | Node.js |
| --- | --- | --- |
| Windows | `winget install --id Git.Git -e --source winget` | `winget install --id OpenJS.NodeJS.LTS -e --source winget` |
| macOS avec Homebrew | `brew install git` | `brew install node@24`, puis la ligne `PATH` que Homebrew affiche |
| macOS sans Homebrew | `xcode-select --install` | l'installateur de nodejs.org, version LTS |
| Debian, Ubuntu | `sudo apt install git` | l'archive LTS de nodejs.org, car la version d'apt est souvent trop ancienne |

Si une commande échoue, donne le lien officiel et attends que la personne ait fini : https://nodejs.org/en/download ou https://git-scm.com/downloads.

Après une installation, le terminal ouvert ne voit pas encore le nouveau programme. Sous Windows, recharge le chemin dans PowerShell, dans la même commande que la suite :

```
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

Si ça ne suffit pas, demande de fermer puis de rouvrir Claude Code.

## 3. Récupérer le dépôt

Si tu n'es pas déjà dedans :

```
git clone https://github.com/HakuKibo/visiteur-critique
```

Si GitHub répond « Repository not found », la personne n'est pas connectée ou n'a pas accès. Sous Windows, une fenêtre de connexion s'ouvre pendant le clone. Ailleurs, propose GitHub CLI : `gh auth login`, puis `gh repo clone HakuKibo/visiteur-critique`.

## 4. Installer l'outil

Dans le dossier `visiteur-critique` :

```
npm install
npx playwright install chromium
```

Sous Linux, si des bibliothèques manquent : `npx playwright install-deps chromium`. Cette commande demande les droits d'administrateur, préviens avant.

## 5. Vérifier

```
npm run verifier
```

Tout doit être marqué « ok ». Sinon, corrige la ligne en échec et relance.

## 6. Finir

Dis en deux phrases que c'est prêt, et comment s'en servir : ouvrir Claude Code dans le dossier `visiteur-critique`, puis écrire `/visiteur-critique https://mon-site.fr`.

Propose de lancer un premier test tout de suite. Si la commande n'est pas encore reconnue, suis directement `.claude/skills/visiteur-critique/SKILL.md`.
