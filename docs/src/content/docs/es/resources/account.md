---
title: Cuenta
description: "metamob.me() indica a qué cuenta pertenece una clave API."
sidebar:
  order: 1
---

## Lo que recibes

`metamob.me()` devuelve el nombre de usuario, la biografía, el avatar y la última actividad de la cuenta de la clave, y lo que Metamob le ha abierto. Nada privado: es lo que muestra el perfil público, sin las misiones.

```ts
const me = await metamob.me();

console.log(me.username); // "Ix-xs"
console.log(me.last_active); // "2026-10-14T09:12:45Z"

if (me.avatar) {
  console.log(me.avatar.name.fr); // el avatar es un monstruo
  console.log(urls.monsterImage(me.avatar)); // su imagen
}
```

## Lo que tiene abierto la cuenta

Enviar mensajes y propuestas de intercambio lo abre Metamob cuenta por cuenta, a petición. `features` dice qué está abierto, para mostrar u ocultar el envío en tu aplicación sin probar la llamada:

```ts
const { features } = await metamob.me();

if (features.trade_proposals_create) {
  // muestra el botón que envía una propuesta
}
```

| Campo | Vale `true` cuando esta llamada está abierta |
| --- | --- |
| `messages_send` | `conversations.send()` |
| `trade_proposals_create` | `tradeProposals.create()` |

En una cuenta donde vale `false`, la llamada responde `FORBIDDEN`. Pueden añadirse otros campos: ignora los que no conozcas.

## Los mensajes sin leer

`metamob.unread()` dice cuántos mensajes esperan sin leer, propuestas de intercambio incluidas, sin recorrer las conversaciones. Una sola llamada, ligera, para saber si hay algo nuevo:

```ts
const { unread_count, has_priority_unread } = await metamob.unread();

if (has_priority_unread) console.log("A message from the Metamob team is waiting");
if (unread_count > 0) {
  const conversations = await metamob.conversations.list().all();
  // abre las que tienen unread_count > 0
}
```

`unread_count` es la suma de los `unread_count` de [`conversations.list()`](/resources/conversations/), conversaciones archivadas incluidas. `has_priority_unread` vale `true` cuando uno de esos mensajes está marcado como importante por el equipo de Metamob.

## De una clave a todo lo demás

Los puntos de acceso públicos piden un nombre de usuario, que da `me()`:

```ts
const { username } = await metamob.me();

const profile = await metamob.users.get(username); // tal como lo ven los demás
console.log(`${profile.quests.length} public quests`);
```

Las misiones de la cuenta, incluidas las ocultas, están en [`metamob.quests`](/resources/quests/). El perfil y las misiones públicas de cualquier jugador están en [`metamob.users`](/resources/users/).

## Validar una clave

`me()` es la llamada más ligera que exige una clave válida: es la prueba adecuada cuando un jugador te da la suya.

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
## Referencia

Cada export tiene su página en la [referencia](/reference/):

| Export | Para qué sirve |
| --- | --- |
| [`Account`](/reference/account/) | La cuenta a la que pertenece una clave API. |
| [`AccountFeatures`](/reference/account-features/) | Lo que Metamob ha abierto a la cuenta a petición: `true` cuando el punto de acceso responde, `false` cuando respondería `FORBIDDEN`. |
| [`Avatar`](/reference/avatar/) | El monstruo que un usuario eligió como avatar. |
| [`UnreadCount`](/reference/unread-count/) | Cuántos mensajes esperan sin leer en la cuenta. |
| [`UserSummary`](/reference/user-summary/) | Un usuario tal como lo devuelve una búsqueda o una coincidencia de intercambio. |
<!-- exports:end -->
