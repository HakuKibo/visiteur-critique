# Visiteur critique

Tu donnes l'adresse de ton site ou de ton jeu web à Claude ou à Codex. Un visiteur exigeant et maladroit teste tout, puis te dit quoi corriger. Il ne modifie rien.

## Installer avec Claude ou Codex

Ouvre [Claude Code](https://claude.com/claude-code) ou [Codex](https://developers.openai.com/codex) sur ton ordinateur et colle ceci :

> Installe-moi https://github.com/HakuKibo/visiteur-critique. Si Git manque, installe-le d'abord depuis la source officielle, avec mon accord. Clone le dépôt, puis suis son INSTALLER.md pour tout installer.

Il vérifie ce qui manque, demande ton accord, installe Node.js et le reste, puis contrôle que tout marche.

## Installer à la main

Il faut [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/en/download) 22 ou plus, et Claude Code ou Codex.

```
git clone https://github.com/HakuKibo/visiteur-critique
cd visiteur-critique
npm install
npx playwright install chromium
npm run verifier
```

## Utiliser

Ouvre Claude Code ou Codex dans ce dossier et écris :

| Outil | Commande |
| --- | --- |
| Claude Code | `/visiteur-critique https://mon-site.fr` |
| Codex | `$visiteur-critique https://mon-site.fr` |

Pas encore testé en entier dans Codex. Il peut te demander l'accès à Internet pour visiter le site : c'est normal. Si tu l'essaies, dis-nous ce qui bloque dans les [issues](https://github.com/HakuKibo/visiteur-critique/issues).

Pour un jeu, c'est la même commande. L'IA y joue coup par coup, sur ordinateur et sur mobile.

## Ce que tu obtiens

Dans `rapports/nom-du-site/` :

| Fichier | Usage |
| --- | --- |
| `rapport.md` | verdict, corrections, plan du site, archétypes et parcours |
| `mobile-*.png`, `desktop-*.png` | les captures qui servent de preuve |
| `releve.json` | tout ce que la visite a mesuré |

Pour un jeu, tu obtiens `rapport.md` et une capture numérotée par coup joué.

Un exemple complet : [exemples/portfolio.md](exemples/portfolio.md).

## Ce que fait la visite

Sur mobile et desktop, elle défile, clique sur les boutons, envoie les formulaires vides, absurdes puis trop longs, tape une mauvaise adresse et parcourt jusqu'à 15 pages.

Les envois de formulaires sont bloqués avant de quitter le navigateur. Les boutons qui paient, suppriment ou déconnectent ne sont pas cliqués : ils sont reconnus à leur texte, donc un bouton mal nommé peut passer.

À lancer seulement sur un site à toi, ou avec l'accord de son propriétaire.

## Limites

- Les archétypes sont des hypothèses d'une IA. Fais confirmer par 3 vraies personnes.
- Les pages derrière une connexion ne sont pas testées.
- Dans un jeu, l'IA regarde des photos entre deux coups : il juge mal les réflexes, le son et la difficulté.
- Un site construit entièrement en JavaScript peut donner un plan incomplet.

## Origine

Idée inspirée d'un skill partagé sur Instagram, qui simulait 100 visiteurs. Méthode, script et textes réécrits.

## Licence

MIT avec Commons Clause : tu peux utiliser l'outil, y compris dans ton entreprise, et vendre tes rapports, mais pas revendre l'outil. Le texte complet est dans [LICENSE](LICENSE).
