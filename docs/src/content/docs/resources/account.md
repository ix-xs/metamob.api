---
title: Compte
description: "metamob.me() indique à quel compte appartient une clé API."
sidebar:
  order: 1
---

## Ce que vous recevez

`metamob.me()` renvoie le pseudo, la bio, l'avatar et la dernière activité du compte de la clé, et ce que Metamob y a ouvert. Rien de privé : c'est ce que montre le profil public, sans les quêtes.

```ts
const me = await metamob.me();

console.log(me.username); // "Ix-xs"
console.log(me.last_active); // "2026-10-14T09:12:45Z"

if (me.avatar) {
  console.log(me.avatar.name.fr); // l'avatar est un monstre
  console.log(urls.monsterImage(me.avatar)); // son image
}
```

## Ce qui est ouvert au compte

Envoyer des messages et des propositions d'échange est ouvert compte par compte par Metamob, sur demande. `features` dit ce qui l'est, pour afficher ou masquer l'envoi dans votre application sans essayer l'appel :

```ts
const { features } = await metamob.me();

if (features.trade_proposals_create) {
  // affiche le bouton qui envoie une proposition
}
```

| Champ | Vaut `true` quand cet appel est ouvert |
| --- | --- |
| `messages_send` | `conversations.send()` |
| `trade_proposals_create` | `tradeProposals.create()` |

Sur un compte où il vaut `false`, l'appel répond `FORBIDDEN`. D'autres champs pourront s'ajouter : ignorez ceux que vous ne connaissez pas.

## Les messages non lus

`metamob.unread()` dit combien de messages attendent sans avoir été lus, propositions d'échange comprises, sans parcourir les conversations. Un seul appel, léger, pour savoir s'il y a du nouveau :

```ts
const { unread_count, has_priority_unread } = await metamob.unread();

if (has_priority_unread) console.log("A message from the Metamob team is waiting");
if (unread_count > 0) {
  const conversations = await metamob.conversations.list().all();
  // ouvrez celles où unread_count > 0
}
```

`unread_count` est la somme des `unread_count` de [`conversations.list()`](/resources/conversations/), conversations archivées comprises. `has_priority_unread` vaut `true` quand l'un de ces messages est signalé comme important par l'équipe Metamob.

## D'une clé à tout le reste

Les points d'accès publics demandent un pseudo, que `me()` donne :

```ts
const { username } = await metamob.me();

const profile = await metamob.users.get(username); // tel que les autres le voient
console.log(`${profile.quests.length} public quests`);
```

Les quêtes du compte, y compris les quêtes masquées, se trouvent sous [`metamob.quests`](/resources/quests/). Le profil et les quêtes publiques de n'importe quel joueur se trouvent sous [`metamob.users`](/resources/users/).

## Valider une clé

`me()` est l'appel le plus léger qui exige une clé valide : c'est le bon test quand un joueur vous donne la sienne.

```ts
async function whose(key: string) {
  try {
    return (await metamob.withKey(key).me()).username;
  } catch (error) {
    if (isMetamobError(error, "UNAUTHORIZED")) return undefined;
    throw error;
  }
}
```

<!-- exports:start -->
## Référence

Chaque export a sa page dans la [référence](/reference/) :

| Export | À quoi il sert |
| --- | --- |
| [`Account`](/reference/account/) | Le compte auquel appartient une clé API. |
| [`AccountFeatures`](/reference/account-features/) | Ce que Metamob a ouvert au compte sur demande : `true` quand le point d'accès répond, `false` quand il répondrait `FORBIDDEN`. |
| [`Avatar`](/reference/avatar/) | Le monstre qu'un joueur a choisi comme avatar. |
| [`UnreadCount`](/reference/unread-count/) | Combien de messages attendent, non lus, sur le compte. |
| [`UserSummary`](/reference/user-summary/) | Un joueur tel que le renvoie une recherche ou une correspondance d'échange. |
<!-- exports:end -->
