# Visiteur critique

Tu donnes l'adresse de ton site à Claude. Un visiteur exigeant et maladroit teste tout, puis te dit quoi corriger. Il ne modifie rien.

## Installer

Il faut Node.js 20 ou plus et [Claude Code](https://claude.com/claude-code).

```
git clone https://github.com/HakuKibo/visiteur-critique
cd visiteur-critique
npm install
npx playwright install chromium
```

## Utiliser

Ouvre Claude Code dans ce dossier et écris :

> /visiteur-critique https://mon-site.fr

## Ce que tu obtiens

Dans `rapports/nom-du-site/` :

| Fichier | Usage |
| --- | --- |
| `rapport.md` | verdict, corrections, plan du site, archétypes et parcours |
| `mobile-*.png`, `desktop-*.png` | les captures qui servent de preuve |
| `releve.json` | tout ce que la visite a mesuré |

Un exemple complet : [exemples/portfolio.md](exemples/portfolio.md).

## Ce que fait la visite

Sur mobile et desktop, elle défile, clique sur les boutons, envoie les formulaires vides, absurdes puis trop longs, tape une mauvaise adresse et parcourt jusqu'à 15 pages.

Les envois de formulaires sont bloqués avant de quitter le navigateur. Les boutons qui paient, suppriment ou déconnectent ne sont pas cliqués : ils sont reconnus à leur texte, donc un bouton mal nommé peut passer.

À lancer seulement sur un site à toi, ou avec l'accord de son propriétaire.

## Limites

- Les archétypes sont des hypothèses d'une IA. Fais confirmer par 3 vraies personnes.
- Les pages derrière une connexion ne sont pas testées.
- Un site construit entièrement en JavaScript peut donner un plan incomplet.

## Origine

Idée inspirée d'un skill partagé sur Instagram, qui simulait 100 visiteurs. Méthode, script et textes réécrits.
