---
title: Account
description: "metamob.me() tells which account an API key belongs to."
sidebar:
  order: 1
---

## What comes back

`metamob.me()` returns the username, the bio, the avatar and the last activity of the account of the key, and what is open to it. Nothing private: it is what the public profile shows, without the quests.

```ts
const me = await metamob.me();

console.log(me.username); // "Ix-xs"
console.log(me.last_active); // "2026-10-14T09:12:45Z"

if (me.avatar) {
  console.log(me.avatar.name.fr); // the avatar is a monster
  console.log(urls.monsterImage(me.avatar)); // its picture
}
```

## What the account can do

Sending messages and trade proposals is open to every account, but only to a player you already have a conversation with (a message or a proposal, sent or received): the first contact is made on the site. `features` stays for the applications that read it, and both its fields are now always `true`:

```ts
const { features } = await metamob.me();

console.log(features.messages_send, features.trade_proposals_create); // true true
```

| Field | Call |
| --- | --- |
| `messages_send` | `conversations.send()` |
| `trade_proposals_create` | `tradeProposals.create()` |

More fields may come: ignore the ones you do not know.

## Unread messages

`metamob.unread()` tells how many messages wait unread, trade proposals included, without going through the conversations. One light call to know whether anything is new:

```ts
const { unread_count, has_priority_unread } = await metamob.unread();

if (has_priority_unread) console.log("A message from the Metamob team is waiting");
if (unread_count > 0) {
  const conversations = await metamob.conversations.list().all();
  // open the ones where unread_count > 0
}
```

`unread_count` is the sum of the `unread_count` of [`conversations.list()`](/resources/conversations/), archived conversations included. `has_priority_unread` is `true` when one of these messages is flagged as important by the Metamob team.

## From a key to everything else

The public endpoints need a username, which `me()` gives:

```ts
const { username } = await metamob.me();

const profile = await metamob.users.get(username); // as others see it
console.log(`${profile.quests.length} public quests`);
```

The quests of the account, hidden ones included, are under [`metamob.quests`](/resources/quests/). The profile and the public quests of any player are under [`metamob.users`](/resources/users/).

## Validating a key

`me()` is the lightest call that requires a valid key: it is the right test when a player gives you theirs.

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
## Reference

Each export has its page in the [reference](/reference/):

| Export | What it is for |
| --- | --- |
| [`Account`](/reference/account/) | The account an API key belongs to. |
| [`AccountFeatures`](/reference/account-features/) | What sending is open to the account. |
| [`Avatar`](/reference/avatar/) | The monster a user picked as their avatar. |
| [`UnreadCount`](/reference/unread-count/) | How many messages wait unread on the account. |
| [`UserSummary`](/reference/user-summary/) | A user as a search or a trade match returns them. |
<!-- exports:end -->
