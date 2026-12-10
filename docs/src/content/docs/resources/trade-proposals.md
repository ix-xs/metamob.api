---
title: Propositions d'échange
description: "Lire les propositions d'échange envoyées et reçues, et en envoyer une."
sidebar:
  order: 8
---

Une proposition d'échange part d'une de vos quêtes, vers un autre joueur. L'API permet de les lire, d'appliquer votre côté, de le défaire ou de les annuler, et d'en envoyer à un joueur avec qui vous avez déjà une conversation. Chacune apparaît aussi dans la [conversation](/resources/conversations/#trade-proposals) avec ce joueur.

## Lister les propositions

`tradeProposals.list()` donne les propositions du compte, la plus récente en premier. C'est une [liste](/basics/lists/) de 50 par page au plus, paginée avec un curseur comme les messages :

```ts
const pending = { direction: "received", status: "pending" } as const;

const waiting = await metamob.tradeProposals.list(pending).all();
const sent = await metamob.tradeProposals.list({ direction: "sent" }).take(20);
const done = await metamob.tradeProposals.list({ quest: slug, status: "completed" });
const going = await metamob.tradeProposals.list({ status: "open" });
```

| Filtre | Valeurs |
| --- | --- |
| `direction` | `"received"` : faites à vous. `"sent"` : faites par vous. `"all"`, la valeur par défaut : les deux |
| `status` | `"pending"`, `"half_applied"`, `"completed"`, `"cancelled"`, ou `"open"` pour celles en cours : `pending` et `half_applied` |
| `quest` | Le slug de l'une de vos quêtes |
| `since` | Une `Date`, ou une date ISO 8601 avec son fuseau horaire comme `"2026-01-27T14:00:00Z"` : seulement les propositions créées à partir de ce moment, inclus |
| `updatedSince` | Même format que `since` : seulement les propositions créées ou modifiées à partir de ce moment, inclus (appliquées, application annulée, annulées, expirées), d'après leur `updated_at` |

Une date sans fuseau horaire, ou que l'API ne saurait pas lire, est refusée avant toute requête.

## Qui donne quoi

`monsters_given` est ce que l'expéditeur donne, `monsters_received` ce que l'expéditeur reçoit. Quand vous êtes le destinataire, lisez-les dans l'autre sens : vous recevez `monsters_given` et vous donnez `monsters_received`.

```ts
const me = await metamob.me();

for await (const proposal of metamob.tradeProposals.list({ status: "pending" })) {
  const mine = proposal.recipient === me.username;
  const incoming = mine ? proposal.monsters_given : proposal.monsters_received;

  for (const { monster_id, quantity } of incoming) {
    console.log(proposal.id, quantity, data.monster(monster_id)?.name.fr);
  }
}
```

Une proposition désigne ses monstres par leur identifiant : [`data.monster()`](/basics/embedded-data/) transforme un identifiant en monstre sans requête.

| `status` | Signification |
| --- | --- |
| `pending` | Personne n'a encore appliqué son côté |
| `half_applied` | Un des deux joueurs a appliqué son côté : voir `applications` |
| `completed` | Les deux côtés sont appliqués |
| `cancelled` | Annulée par `cancelled_by`, ou expirée quand `cancelled_by` vaut `null` |

Une proposition `pending` porte `expires_at`, la date à laquelle elle sera annulée d'elle-même : si personne n'a appliqué son côté au bout de 30 jours, elle passe à `cancelled`, sans `cancelled_by`. L'heure est approchée, l'annulation passe une fois par jour. Dans tout autre état, `expires_at` vaut `null`.

## Lire une proposition

`tradeProposals.get()` prend un identifiant, ou une proposition tirée d'une liste. La réponse ajoute `viewer`, votre côté de la proposition : votre rôle, si vous avez appliqué votre côté et jusqu'à quand le défaire (`unapply_until`), ce qui sort de votre quête (`removed`) et ce qui y entre (`added`).

```ts
const proposal = await metamob.tradeProposals.get(57);

proposal.viewer.role; // "sender" ou "recipient"
proposal.viewer.applied; // vous avez appliqué votre côté

for (const { monster_id, owned, quantity } of proposal.viewer.added) {
  const name = data.monster(monster_id)?.name.fr;
  console.log(name, `${owned ?? 0} owned, ${quantity} coming`);
}
```

Chaque monstre de `removed` et de `added` porte `owned` : le nombre d'exemplaires que vous en possédez maintenant. Une fois votre côté appliqué, il en tient déjà compte. Il vaut `null` quand vous n'avez pas de quête de ce type sur ce serveur.

`create()`, `apply()`, `unapply()` et `cancel()` renvoient la proposition sous la même forme.

## Faire une proposition

`tradeProposals.create()` envoie une proposition depuis l'une de vos quêtes. Ses champs portent les mêmes noms qu'en lecture : `recipient`, `sender_quest`, `recipient_quest`, `monsters_given` et `monsters_received`. Les monstres s'écrivent comme pour [`quests.setMonsters()`](/resources/quests/#recording-many-monsters), par identifiant ou par nom :

```ts
// Un partenaire et sa quête, tels que matches() les trouve.
const match = await metamob.quests.matches(slug).first();

if (match) {
  const proposal = await metamob.tradeProposals.create({
    recipient: match.user.username,
    sender_quest: slug,
    recipient_quest: match.quest.slug,
    monsters_given: { "Tofu Maléfique": 1 },
    monsters_received: { "Bouftou Royal": 1 },
  });
  console.log(proposal.id, proposal.status); // "pending"
}
```

`recipient`, `sender_quest` et `recipient_quest` sont obligatoires. `recipient_quest` est le slug de la quête de l'autre joueur, que `quests.matches()` donne pour chaque partenaire. Les deux quêtes doivent être du même type et sur le même serveur. Il faut au moins un monstre, d'un côté ou de l'autre, et 200 au plus de chaque côté.

:::note
Comme pour les messages, une proposition ne part que vers un joueur avec qui vous avez déjà une conversation : le premier contact se fait sur le site, sinon l'API répond `FORBIDDEN`. Les règles sont celles du site : `FORBIDDEN` quand l'un des deux joueurs a bloqué l'autre, `RATE_LIMITED` au-delà des limites anti-spam.
:::

Une proposition n'est jamais retentée, quel que soit l'échec : envoyée deux fois, elle existerait en double. Après un délai dépassé ou une coupure réseau, consultez `list({ direction: "sent" })` avant de la renvoyer.

## Appliquer une proposition

`tradeProposals.apply()` applique votre côté de la proposition à votre quête : ce que vous donnez en sort, ce que vous recevez y entre. Cela vaut pour l'expéditeur comme pour le destinataire, et la proposition passe à `completed` quand les deux côtés sont appliqués. Contrairement à l'envoi, c'est ouvert à toutes les clés :

```ts
const proposal = await metamob.tradeProposals.apply(57);

proposal.status; // "half_applied", ou "completed" si l'autre côté l'était déjà
proposal.viewer.applied; // true
```

S'il vous manque des exemplaires d'un monstre à donner, rien n'est modifié et l'API répond `CONFLICT`, avec ce que vous possédez et ce qui est demandé. Avec `allowPartial: true`, la proposition est appliquée quand même, chaque quantité réduite à ce que vous possédez : `viewer.clamped` vaut alors `true`, et `applied_quantity` donne ce qui a vraiment bougé pour chaque monstre. `clamped` vaut aussi `true` quand un monstre reçu dépasserait la quantité maximale.

```ts
const proposal = await metamob.tradeProposals.apply(57, { allowPartial: true });
const { clamped, removed } = proposal.viewer;

if (clamped) {
  for (const { monster_id, quantity, applied_quantity } of removed) {
    const name = data.monster(monster_id)?.name.fr;
    console.log(name, `${applied_quantity} of ${quantity}`); // ce qui a vraiment bougé
  }
}
```

Appliquer deux fois, ou appliquer une proposition annulée, répond aussi `CONFLICT`. `apply()` n'est jamais retenté : après un délai dépassé, relisez la proposition avec `get()` avant de recommencer.

## Annuler votre application

Pendant 2 heures après avoir appliqué votre côté, `tradeProposals.unapply()` le défait : ce que vous avez donné revient dans votre quête, ce que vous avez reçu en repart, pour les quantités qui ont vraiment bougé. L'autre joueur n'est ni modifié ni prévenu. `viewer.unapply_until` donne la limite, et vaut `null` quand il n'y a rien à défaire :

```ts
const proposal = await metamob.tradeProposals.get(57);

if (proposal.viewer.unapply_until) {
  const undone = await metamob.tradeProposals.unapply(proposal);

  for (const { monster_id, quantity, applied_quantity } of undone.viewer.removed) {
    const name = data.monster(monster_id)?.name.fr;
    console.log(name, `${applied_quantity} of ${quantity}`); // ce qui est revenu dans votre quête
  }
}
```

La réponse est la proposition, avec `viewer.applied` revenu à `false`. Si vous avez modifié vos quantités entre-temps, l'annulation peut n'être que partielle : un monstre reçu déjà utilisé, ou la quantité maximale atteinte. `viewer.clamped` vaut alors `true`, et `applied_quantity` dit ce qui a vraiment bougé.

C'est possible même si la proposition a été annulée depuis. Sinon, vous pouvez ensuite l'appliquer de nouveau, ou l'annuler. Après la limite, sur une proposition que vous n'avez pas appliquée, ou appliquée avant que Metamob ajoute cette possibilité, l'API répond `CONFLICT` : corrigez alors vos quantités à la main. Comme `apply()`, `unapply()` n'est jamais retenté.

## Annuler ou refuser

`tradeProposals.cancel()` annule une proposition que vous avez envoyée, ou refuse une proposition reçue. C'est possible tant que vous n'avez pas appliqué votre côté, même si l'autre joueur a appliqué le sien :

```ts
const proposal = await metamob.tradeProposals.cancel(57);

proposal.status; // "cancelled"
```

Une proposition déjà annulée, ou que vous avez déjà appliquée, répond `CONFLICT`. Comme `apply()`, `cancel()` n'est jamais retenté.

## Surveiller les nouvelles propositions

Interrogée régulièrement avec `since`, la liste donne ce qui est arrivé depuis la dernière fois, par exemple pour un bot qui vous prévient :

```ts
let lastCheck = new Date();

setInterval(async () => {
  const since = lastCheck;
  lastCheck = new Date();

  const fresh = await metamob.tradeProposals
    .list({ direction: "received", since })
    .all();
  for (const proposal of fresh) console.log(`New proposal from ${proposal.sender}`);
}, 5 * 60_000);
```

`read_at` reste à `null` tant que le destinataire n'a pas ouvert la proposition sur le site.

Pour suivre aussi ce qui change sur les propositions déjà là (une application, une annulation, une expiration), passez `updatedSince` : chaque proposition porte `updated_at`, la date de son dernier changement. Rappelez la liste avec le `updated_at` le plus récent déjà reçu :

```ts
let lastUpdate = new Date();

setInterval(async () => {
  const changed = await metamob.tradeProposals.list({ updatedSince: lastUpdate }).all();
  for (const proposal of changed) {
    console.log(`${proposal.id}: ${proposal.status}`);
    const at = new Date(proposal.updated_at);
    if (at > lastUpdate) lastUpdate = at;
  }
}, 5 * 60_000);
```

La date donnée est incluse : la dernière proposition déjà vue revient au tour suivant. Gardez les `id` déjà traités si ce doublon vous gêne.

## Limites et erreurs

- `apply()`, `unapply()` et `cancel()` répondent `NOT_FOUND` pour une proposition qui n'existe pas ou à laquelle vous ne participez pas, et `CONFLICT` pour une proposition déjà annulée, déjà appliquée par vous, ou dont votre quête a été supprimée.
- `create()` refuse avant l'envoi une proposition sans aucun monstre, une quantité hors de 1 à 99, un monstre nommé deux fois du même côté, ou plus de 200 monstres d'un même côté.
- L'API répond `BAD_REQUEST` pour un monstre qui n'est pas dans la quête, pour un monstre dont vous donnez plus d'exemplaires que vous n'en possédez, ou pour deux quêtes de types ou de serveurs différents, et `NOT_FOUND` pour une quête qui n'existe pas ou, pour `sender_quest`, qui n'est pas la vôtre.
- `NOT_FOUND` pour une proposition qui n'existe pas ou qui n'est pas la vôtre.
- `BAD_REQUEST` pour une `quest` qui n'est pas l'une de vos quêtes, et pour un `direction` ou un `status` que l'API ne connaît pas.
- Un identifiant, une quête ou une date invalide est refusé avant d'être envoyé.
- Les propositions appartiennent au compte de la clé. Rien ici n'est mis en cache par défaut.

<!-- exports:start -->
## Référence

Chaque export a sa page dans la [référence](/reference/) :

| Export | À quoi il sert |
| --- | --- |
| [`TradeProposals`](/reference/trade-proposals/) | Les propositions d'échange du compte : celles que vous avez envoyées et celles que vous avez reçues, sur toutes les quêtes. |
| [`ApplyProposalOptions`](/reference/apply-proposal-options/) | Options de [`TradeProposals.apply`](/reference/trade-proposals/). |
| [`ConversationProposal`](/reference/conversation-proposal/) | Une proposition d'échange telle qu'elle apparaît dans une conversation, parmi les messages. |
| [`NewTradeProposal`](/reference/new-trade-proposal/) | Ce qu'envoie [`TradeProposals.create`](/reference/trade-proposals/). |
| [`ProposalMonster`](/reference/proposal-monster/) | Une quantité d'un monstre dans une proposition d'échange. |
| [`ProposalMonsterDetail`](/reference/proposal-monster-detail/) | Un monstre qui sort de votre quête ou y entre avec une proposition d'échange, avec ce que vous en possédez maintenant. |
| [`ProposalQuest`](/reference/proposal-quest/) | La quête d'un des deux côtés d'une proposition d'échange. |
| [`ProposalQuestTemplate`](/reference/proposal-quest-template/) | Le modèle de quête d'une proposition d'échange : quel type de quête, dans quelle version du jeu. |
| [`ProposalViewer`](/reference/proposal-viewer/) | Votre côté d'une proposition d'échange. |
| [`TradeProposal`](/reference/trade-proposal/) | Une proposition d'échange entre deux joueurs. |
| [`TradeProposalDetail`](/reference/trade-proposal-detail/) | Une proposition d'échange lue seule, avec votre côté. |
| [`TradeProposalListParams`](/reference/trade-proposal-list-params/) | Filtres de [`TradeProposals.list`](/reference/trade-proposals/). |
<!-- exports:end -->
