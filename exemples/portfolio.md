# Rapport : portfolio de Kibo

Version testée : la pull request 1 de `redfolio`, lancée en local le 1er janvier 2027. La limite de visites a été levée sur cette copie pour obtenir le plan complet.

## Verdict

Je sais en deux secondes ce que tu fais et où cliquer. Mais ta page légale contredit ton site, et je dois plisser les yeux pour lire la moitié du reste.

## Premier regard

- C'est quoi : quelqu'un qui crée des sites sur mesure.
- C'est pour qui : « des marques qui ont quelque chose à dire ». Un artisan peut croire que ce n'est pas pour lui.
- Quoi faire : cliquer sur « Parler de mon projet ».

## Corrections

| Gravité | Problème et preuve | Correction |
|---|---|---|
| Bloquant | Le site n'accepte que 5 requêtes par 5 minutes et par visiteur. Le parcours s'est arrêté sur une erreur 429. | Passer la limite générale à 100 dans `nuxt.config.ts`. Garder 3 envois par 10 minutes pour le formulaire. |
| Gênant | Les mentions légales annoncent « aucune requête vers des serveurs tiers ». Le site en ligne appelle pourtant `static.cloudflareinsights.com`, et un outil de statistiques sur `analytics.hakukibo.com`. | Désactiver Cloudflare Web Analytics, ou décrire les deux outils dans la page. |
| Gênant | Les mentions légales indiquent « Site : hakukibo.com » et le titre « HakuKibo ». | Écrire « Site : nguyendavid.fr » et « Mentions légales — Nguyen David ». |
| Gênant | L'image de partage `og.jpg` n'existe pas : erreur 404 en ligne. Un lien envoyé par message s'affiche donc sans image. | Ajouter `public/og.jpg`, en 1200×630. |
| Gênant | Ni prix ni délai. La question « C'est pour quand ? » répond au délai de réponse, pas à celui du site. | Renommer en « Quand aurai-je une réponse ? », puis ajouter un prix de départ et une durée. |
| Gênant | Étiquettes du formulaire à 9 px, questions fréquentes à 11 px, en gris pâle. | 12 px minimum, et un gris plus foncé. |
| Gênant | Le bouton du menu mobile mesure 30×17 px, et s'annonce « Toggle menu ». | Zone de 44×44 px, et « Ouvrir le menu ». |
| Détail | La touche Échap ne ferme pas le menu mobile. | Le fermer avec Échap. |
| Détail | « ABOUT US » et « CONTACT US » pour une personne seule, sur un site en français. | « À PROPOS » et « ME CONTACTER ». |

## Plan du site

Actuel :

```mermaid
graph TD
  A[Accueil] --> B[À propos]
  A --> C[Travaux]
  A --> D[Stack]
  A --> E[Contact]
  A --> M[Mentions légales]
  C --> P1[Mazuki Movie]
  C --> P2[Hakukibo Labs]
  C --> P3[Brief of the Week]
  P1 --> T[Tous les projets]
  P2 --> T
  P3 --> T
```

La page « Tous les projets » n'est pas accessible depuis l'accueil. Avec trois projets déjà affichés, ce n'est pas gênant.

Conseillé : les travaux d'abord, puis l'offre, et la stack en dernier.

```mermaid
graph TD
  A[Accueil] --> C[Travaux]
  A --> O[Offre : prix et délai]
  A --> B[À propos et stack]
  A --> E[Contact]
  A --> M[Mentions légales]
  C --> P[Pages projets]
  P --> E
```

## Archétypes

Hypothèses, à confirmer.

| | Le petit patron | Le créateur | Le recruteur |
|---|---|---|---|
| Qui | Artisan ou commerçant, pressé | Streameur ou petite marque, attiré par le style | Agence ou PME, trie des profils |
| Cherche | Un site simple, un prix | Une identité forte | Un niveau, une disponibilité |
| Rassuré par | « Sites web sur mesure », réponse sous 72 h | L'univers rouge et crème | Les niveaux annoncés franchement |
| Fuit à cause de | Aucun prix, mots techniques | Aucun exemple lié à son métier | Ni CV, ni recherche précisée |

Le plus important : le petit patron, car le site vise des clients freelance.

## Parcours

Le petit patron :

| Étape | Ce qu'il fait | Ce qui bloque | Correction |
|---|---|---|---|
| Arrivée | Lit « Je crée des sites web sur mesure » | Rien | Garder |
| Preuve | Regarde les travaux | Aucun commerce | Ajouter un projet pour un commerce, même fictif et signalé comme tel |
| Prix | Lit « Quel budget prévoir ? » | Aucun chiffre | Prix de départ |
| Contact | Remplit le formulaire | Étiquettes minuscules | 12 px minimum |

Le créateur :

| Étape | Ce qu'il fait | Ce qui bloque | Correction |
|---|---|---|---|
| Arrivée | Aime le style | Rien | Garder |
| Preuve | Ouvre Hakukibo Labs | « Bot Twitch » affiché, absent du texte | Mettre les outils à jour |
| Contact | Clique sur « Parlons-en » | Rien | Garder |

Le recruteur :

| Étape | Ce qu'il fait | Ce qui bloque | Correction |
|---|---|---|---|
| Arrivée | Lit « junior » | Rien | Garder |
| Niveau | Regarde la stack | « 50 % remote · freelance » est obscur | Écrire la disponibilité en clair |
| Suite | Cherche un CV | Absent | Lien vers un CV ou un profil |

## À garder

- L'identité visuelle et le ton des réponses.
- Le formulaire tient bon : champs vides et mauvais email refusés, textes trop longs coupés, double clic envoyé une seule fois.
- Une mauvaise adresse renvoie bien une erreur 404.

## Pas testé

La réception réelle d'un message, la vitesse sur une connexion lente, et la navigation au clavier.

Archétypes imaginés par une IA : fais confirmer par 3 vraies personnes.
