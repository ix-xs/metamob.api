---
title: Conta
description: "metamob.me() diz a qual conta uma chave de API pertence."
sidebar:
  order: 1
---

## O que é retornado

`metamob.me()` retorna o nome de usuário, a bio, o avatar e a última atividade da conta da chave, e o que está liberado para ela. Nada privado: é o que o perfil público mostra, sem as missões.

```ts
const me = await metamob.me();

console.log(me.username); // "Ix-xs"
console.log(me.last_active); // "2026-10-14T09:12:45Z"

if (me.avatar) {
  console.log(me.avatar.name.fr); // o avatar é um monstro
  console.log(urls.monsterImage(me.avatar)); // a imagem dele
}
```

## O que a conta pode fazer

O envio de mensagens e de propostas de troca está liberado para todas as contas, mas só para um jogador com quem você já tem uma conversa (uma mensagem ou uma proposta, enviada ou recebida): o primeiro contato se faz no site. `features` continua lá para os aplicativos que o leem, e seus dois campos agora valem sempre `true`:

```ts
const { features } = await metamob.me();

console.log(features.messages_send, features.trade_proposals_create); // true true
```

| Campo | Chamada |
| --- | --- |
| `messages_send` | `conversations.send()` |
| `trade_proposals_create` | `tradeProposals.create()` |

Outros campos podem surgir: ignore os que você não conhece.

## As mensagens não lidas

`metamob.unread()` diz quantas mensagens esperam não lidas, propostas de troca incluídas, sem percorrer as conversas. Uma única chamada, leve, para saber se há novidade:

```ts
const { unread_count, has_priority_unread } = await metamob.unread();

if (has_priority_unread) console.log("A message from the Metamob team is waiting");
if (unread_count > 0) {
  const conversations = await metamob.conversations.list().all();
  // abra as que têm unread_count > 0
}
```

`unread_count` é a soma dos `unread_count` de [`conversations.list()`](/resources/conversations/), conversas arquivadas incluídas. `has_priority_unread` vale `true` quando uma dessas mensagens está marcada como importante pela equipe do Metamob.

## De uma chave a todo o resto

Os endpoints públicos precisam de um nome de usuário, que `me()` fornece:

```ts
const { username } = await metamob.me();

const profile = await metamob.users.get(username); // como os outros o veem
console.log(`${profile.quests.length} public quests`);
```

As missões da conta, incluindo as ocultas, estão em [`metamob.quests`](/resources/quests/). O perfil e as missões públicas de qualquer jogador estão em [`metamob.users`](/resources/users/).

## Validar uma chave

`me()` é a chamada mais leve que exige uma chave válida: é o teste certo quando um jogador dá a chave dele a você.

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
## Referência

Cada export tem sua página na [referência](/reference/):

| Export | Para que serve |
| --- | --- |
| [`Account`](/reference/account/) | A conta à qual uma chave de API pertence. |
| [`AccountFeatures`](/reference/account-features/) | O que o envio tem liberado na conta. |
| [`Avatar`](/reference/avatar/) | O monstro que um usuário escolheu como avatar. |
| [`UnreadCount`](/reference/unread-count/) | Quantas mensagens esperam não lidas na conta. |
| [`UserSummary`](/reference/user-summary/) | Um usuário como uma busca ou uma correspondência de troca o retorna. |
<!-- exports:end -->
