# Papillote : construire un monde autour du livre

Note de direction écrite avant le code (mission « Build a world », 28/11/2026).
Version précédente sauvegardée : `ANCIENNES-VERSIONS/11-livre-avant-monde`.

## 1. Pourquoi l'espace paraissait vide

Constat fait dans le navigateur, chapitre par chapitre :

- **Un seul plan.** Le livre est posé sur un sol uni de la couleur du chapitre, qui se fond dans un fond de même couleur. Il n'y a ni premier plan, ni second plan, ni horizon : l'œil n'a aucune échelle.
- **La caméra plonge à ~40°.** Avec cet angle, le « fond » de l'image, c'est le sol. Un décor posé loin derrière le livre sortirait du cadre. La richesse doit donc vivre **sur la table, autour du livre**, et pas sur un horizon lointain.
- **Les personnages n'habitent nulle part.** Ils tombaient du ciel puis disparaissaient. Ils ne laissaient aucune trace et ne revenaient jamais à une place à eux, si bien que le monde ne pouvait pas sembler habité.
- **Rien ne réagit à rien.** Une page qui tourne ne déplace pas d'air, et le sol ne bouge pas. Le livre est un objet animé dans un espace mort.

## 2. Trois directions étudiées

| | A. L'atelier géant | B. Le pays plié (retenue) | C. L'encrier de nuit |
|---|---|---|---|
| Décor | Le livre sur la table d'un imprimeur : tubes d'encre, rouleaux et masters géants autour des personnages minuscules. | Le pop-up déborde du livre : collines, arbres et maisons de carton prédécoupé se dressent sur la table autour de lui, comme si le livre avait imprimé son propre paysage. | Un fond noir, des encres qui flottent et des repères de calage en guise d'étoiles. |
| Personnages | Ouvriers d'atelier, à l'échelle d'une puce. | Six pompons d'encre, chacun avec sa maison dans le pays. | Des lucioles d'encre. |
| Rôle du livre | Un objet parmi d'autres. | **La source du monde** : chaque chapitre réimprime le paysage à son encre. | Un portail. |
| Narration | Le travail d'impression. | Les pompons se relaient pour faire visiter le livre : celui du chapitre se perche sur le titre, le suivant attend au coin de la page. | Contemplative, peu de récit. |
| Interactions | Objets à manipuler. | Le souffle de la page, le monde qui se réimprime, les pompons passeurs de pages. | Faibles. |
| Son | Machines. | Papier, vent léger, petites voix, boîte à musique. | Drone. |
| Risque | Le livre perd son statut d'objet central. | Surcharge : à doser. | Retour au vide. |

**Choix : B, le pays plié.** C'est la seule direction où le monde *naît du livre* : il reste le protagoniste, et tout ce qui l'entoure a la même matière que lui (carton prédécoupé, plis, encre riso). A et C ont été écartées : A rapetisse le livre, C ne règle pas le vide.

## 3. Le nom : Papillote

| Nom | Pour | Contre |
|---|---|---|
| Calage | Juste techniquement. | Froid : il parle de la machine, pas du monde. |
| Pli | Très court, dit le pop-up. | Trop abstrait, difficile à faire exister. |
| Tirette | Vrai vocabulaire du livre animé. | Mécanique, sans chaleur. |
| Encrier | Dit l'encre. | Lourd, scolaire. |
| **Papillote** | **Trois sens à la fois** : une papillote est un *papier enroulé* (on frisait les cheveux avec des papillotes, donc des boucles, une fourrure) ; *papilloter*, c'est *cligner des yeux* ; et le mot sonne doux, joueur, mémorable. Papier + boucles + regard = le livre, les pompons et leurs yeux. | Un peu long (9 lettres). |

Le symbole est dessiné pour le projet (voir `docs/IDENTITE.md`) : **un livre ouvert vu du dessus, qui forme un œil**. Les deux pages sont les paupières et le point d'encre est la pupille. Le livre cligne, autrement dit il papillote. Ce n'est pas un pompon détourné.

## 4. Les six pompons

Ce sont des boules de fibres d'encre. Leur fourrure est faite de couches (shells) calculées sur la carte graphique, avec des yeux en volume et des paupières qui clignent. Chacun a une silhouette et un comportement qui lui sont propres.

| Encre | Nom | Silhouette | Caractère | Comportement visible |
|---|---|---|---|---|
| Noir | **Plomb** | Large, poils longs | Le doyen, calme | Lit le livre par-dessus la page, bâille, paupières lourdes |
| Rose | **Bulle** | Petite, poil ras | Énergique | Petits sauts sur place, saute de joie quand une page tourne |
| Bleu | **Brume** | Nuage, poil flou | Timide | Se détourne et se tasse quand le curseur approche, puis jette un œil |
| Jaune | **Zeste** | Œuf haut, une houppe | Curieux | Penche la tête, suit le papillon et le curseur |
| Vert | **Mousse** | Écrasé, poil tombant | Maladroit, dormeur | S'endort avant les autres, vacille en atterrissant |
| Orange | **Braise** | Rond, poil bouclé | Musicienne | Se balance doucement, davantage quand l'ambiance sonore joue |

Le jeu des gestes cachés est conservé. Un pompon dont le geste n'a pas encore été trouvé est **pâle**, comme une épreuve à peine encrée. Quand on trouve le geste, il reçoit toute son encre.

## 5. Storyboard et spatialisation

```
          arrière-plan   collines de carton en lisière du cadre, maisons des pompons du fond
     ┌──────────────────────────────────────────────────────────────┐
     │  maison Brume      [ TITRE DU CHAPITRE ]       télescope Zeste │
     │  maison Bulle         ↑ le pompon du chapitre    champignon     │  second plan
     │  encrier Plomb     ┌─────────┬─────────┐          boîte Braise │  (arbres, herbes)
     │                    │ page G  │ page D  │                       │
     │                    └─────────┴─────────┘                       │
     │          (L) pompon précédent       (R) pompon suivant         │  premier plan
     └──────────────────────────────────────────────────────────────┘
       touffes floues au premier plan (coin bas gauche), papillon de papier
```

- **Trois places en scène.** Le pompon du chapitre se perche sur le titre. Le suivant (R) attend au coin bas de la page de droite, prêt à la tourner. Le précédent (L) est assis au coin gauche. Les autres sont chez eux, dans le paysage.
- **La relève (page suivante) :**
  1. R saute sur le coin de la page (0,3 s). La page ne part qu'à son atterrissage : c'est lui qui la pousse.
  2. Il se laisse porter par la page qui se soulève.
  3. Quand elle passe la verticale, il bondit sur le nouveau titre, qui a fini de tomber.
  4. Pendant ce temps, l'ancien hôte saute du titre vers L : leurs trajectoires se croisent en hauteur et en profondeur, et ils se regardent.
  5. L'ancien L rentre chez lui en sautillant, et le pompon suivant arrive de sa maison vers R.
- **Page précédente :** la même séquence en miroir.
- **Saut de plusieurs chapitres :** pas de passeur ; chacun rejoint sa place par le chemin le plus court qui contourne le livre (jamais à travers).

## 6. Les cinq interactions signatures

1. **Le souffle de la page.** Chaque page qui tourne pousse de l'air : les herbes, les arbres, la fourrure des pompons et le papillon réagissent en vague, du plus proche au plus lointain.
2. **La relève.** C'est la chorégraphie décrite ci-dessus : le pompon passeur fait tourner la page.
3. **Les pompons passeurs.** Cliquer le pompon de droite tourne la page suivante, celui de gauche la précédente. Laissé seul, le pompon de droite tire le coin de la page pour inviter à la tourner.
4. **Le monde se réimprime.** Quand l'encre du nouveau chapitre traverse la table, chaque élément du paysage se replie et se relève, réimprimé dans la nouvelle encre.
5. **La carte du pocheton.** Elle glisse sous la poche, sort par l'ouverture, se dégage, puis se dresse face au lecteur avec un léger balancement. Rien ne traverse la poche.

## 7. Son

L'ambiance devient plus douce et plus chaude :
- une nappe plus feutrée, avec quelques notes de boîte à musique très espacées ;
- un vrai souffle de papier synchronisé avec la page, qui se pose sans claquer ;
- une petite voix « mm » par pompon ;
- un vent léger quand le monde se réimprime.

Tout est synthétisé en direct (Web Audio) : aucun fichier sonore, rien à licencier. Rien ne joue avant le choix « Entrer avec le son ».

## 8. Garde-fous

- Le rendu reste à la demande : quand les pompons dorment, plus rien ne bouge et le dessin s'arrête.
- Le mode léger utilise moitié moins de couches de fourrure.
- Avec les animations réduites, tout est placé sans trajet.
- Aucun contenu factuel n'est inventé. Les noms des pompons relèvent de la fiction du monde, pas du profil de l'étudiant.
