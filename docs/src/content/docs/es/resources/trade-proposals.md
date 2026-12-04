---
title: Propuestas de intercambio
description: "Leer las propuestas de intercambio enviadas y recibidas, y enviar una."
sidebar:
  order: 8
---

Una propuesta de intercambio sale de una de tus misiones, hacia otro jugador. La API permite leerlas, aplicar tu lado, deshacerlo o cancelarlas, y enviarlas cuando el envío está abierto en la cuenta. Cada una aparece también en la [conversación](/resources/conversations/#trade-proposals) con ese jugador.

## Listar las propuestas

`tradeProposals.list()` da las propuestas de la cuenta, la más reciente primero. Es una [lista](/basics/lists/) de 50 por página como máximo, paginada con un cursor como los mensajes:

```ts
const pending = { direction: "received", status: "pending" } as const;

const waiting = await metamob.tradeProposals.list(pending).all();
const sent = await metamob.tradeProposals.list({ direction: "sent" }).take(20);
const done = await metamob.tradeProposals.list({ quest: slug, status: "completed" });
const going = await metamob.tradeProposals.list({ status: "open" });
```

| Filtro | Valores |
| --- | --- |
| `direction` | `"received"`: las que te han hecho. `"sent"`: las que has hecho tú. `"all"`, el valor por defecto: las dos |
| `status` | `"pending"`, `"half_applied"`, `"completed"`, `"cancelled"`, o `"open"` para las que siguen en curso: `pending` y `half_applied` |
| `quest` | El slug de una de tus misiones |
| `since` | Una `Date`, o una fecha ISO 8601 con su zona horaria como `"2026-01-27T14:00:00Z"`: solo las propuestas creadas a partir de ese momento, incluido |
| `updatedSince` | Mismo formato que `since`: solo las propuestas creadas o modificadas a partir de ese momento, incluido (aplicadas, aplicación deshecha, canceladas, caducadas), según su `updated_at` |

Una fecha sin zona horaria, o que la API no sabría leer, se rechaza antes de cualquier solicitud.

## Quién da qué

`monsters_given` es lo que da el remitente, `monsters_received` lo que recibe el remitente. Cuando eres el destinatario, léelos en el otro sentido: recibes `monsters_given` y das `monsters_received`.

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

Una propuesta designa sus monstruos por su identificador: [`data.monster()`](/basics/embedded-data/) convierte un identificador en un monstruo sin solicitud.

| `status` | Significado |
| --- | --- |
| `pending` | Nadie ha aplicado todavía su lado |
| `half_applied` | Uno de los dos jugadores ha aplicado su lado: consulta `applications` |
| `completed` | Los dos lados están aplicados |
| `cancelled` | Cancelada por `cancelled_by`, o caducada cuando `cancelled_by` vale `null` |

Una propuesta `pending` lleva `expires_at`, la fecha en la que se cancelará sola: si nadie ha aplicado su lado al cabo de 30 días, pasa a `cancelled`, sin `cancelled_by`. La hora es aproximada, la cancelación se hace una vez al día. En cualquier otro estado, `expires_at` vale `null`.

## Leer una propuesta

`tradeProposals.get()` toma un identificador, o una propuesta sacada de una lista. La respuesta añade `viewer`, tu lado de la propuesta: tu papel, si aplicaste tu lado y hasta cuándo puedes deshacerlo (`unapply_until`), lo que sale de tu misión (`removed`) y lo que entra (`added`).

```ts
const proposal = await metamob.tradeProposals.get(57);

proposal.viewer.role; // "sender" o "recipient"
proposal.viewer.applied; // aplicaste tu lado

for (const { monster_id, owned, quantity } of proposal.viewer.added) {
  const name = data.monster(monster_id)?.name.fr;
  console.log(name, `${owned ?? 0} owned, ${quantity} coming`);
}
```

Cada monstruo de `removed` y de `added` lleva `owned`: el número de ejemplares que posees ahora. Una vez aplicado tu lado, ya lo tiene en cuenta. Vale `null` cuando no tienes ninguna misión de ese tipo en ese servidor.

`create()`, `apply()`, `unapply()` y `cancel()` devuelven la propuesta con la misma forma.

## Hacer una propuesta

`tradeProposals.create()` envía una propuesta desde una de tus misiones. Sus campos llevan los mismos nombres que en la lectura: `recipient`, `sender_quest`, `recipient_quest`, `monsters_given` y `monsters_received`. Los monstruos se escriben como para [`quests.setMonsters()`](/resources/quests/#recording-many-monsters), por identificador o por nombre:

```ts
// Un socio y su misión, tal como los encuentra matches().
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

`recipient`, `sender_quest` y `recipient_quest` son obligatorios. `recipient_quest` es el slug de la misión del otro jugador, que `quests.matches()` da para cada socio. Las dos misiones deben ser del mismo tipo y estar en el mismo servidor. Hace falta al menos un monstruo, de un lado o del otro, y 200 como máximo en cada lado.

:::note
El envío está cerrado por defecto: Metamob lo abre cuenta por cuenta, a petición, y sin eso la API responde `FORBIDDEN`. [`features`](/resources/account/#what-the-account-can-do) dice si lo está. Las reglas son las del sitio: `FORBIDDEN` cuando uno de los dos jugadores ha bloqueado al otro, `RATE_LIMITED` por encima de los límites antispam.
:::

Una propuesta nunca se reintenta, sea cual sea el fallo: enviada dos veces, existiría por duplicado. Después de un tiempo agotado o un corte de red, consulta `list({ direction: "sent" })` antes de reenviarla.

## Aplicar una propuesta

`tradeProposals.apply()` aplica tu lado de la propuesta a tu misión: lo que das sale de ella, lo que recibes entra. Vale para el remitente y para el destinatario, y la propuesta pasa a `completed` cuando los dos lados están aplicados. A diferencia del envío, está abierto a todas las claves:

```ts
const proposal = await metamob.tradeProposals.apply(57);

proposal.status; // "half_applied", o "completed" si el otro lado ya lo estaba
proposal.viewer.applied; // true
```

Si te faltan ejemplares de un monstruo que das, no se modifica nada y la API responde `CONFLICT`, con lo que posees y lo que se pide. Con `allowPartial: true`, la propuesta se aplica igualmente, con cada cantidad reducida a lo que posees: `viewer.clamped` vale entonces `true`, y `applied_quantity` da lo que se movió de verdad para cada monstruo. `clamped` también vale `true` cuando un monstruo que recibes superaría la cantidad máxima.

```ts
const proposal = await metamob.tradeProposals.apply(57, { allowPartial: true });
const { clamped, removed } = proposal.viewer;

if (clamped) {
  for (const { monster_id, quantity, applied_quantity } of removed) {
    const name = data.monster(monster_id)?.name.fr;
    console.log(name, `${applied_quantity} of ${quantity}`); // lo que se movió de verdad
  }
}
```

Aplicar dos veces, o aplicar una propuesta cancelada, también responde `CONFLICT`. `apply()` nunca se reintenta: tras un tiempo de espera agotado, vuelve a leer la propuesta con `get()` antes de intentarlo de nuevo.

## Deshacer tu aplicación

Durante las 2 horas siguientes a aplicar tu lado, `tradeProposals.unapply()` lo deshace: lo que diste vuelve a tu misión, lo que recibiste sale de ella, en las cantidades que se movieron de verdad. El otro jugador no se modifica ni se le avisa. `viewer.unapply_until` da el límite, y vale `null` cuando no hay nada que deshacer:

```ts
const proposal = await metamob.tradeProposals.get(57);

if (proposal.viewer.unapply_until) {
  const undone = await metamob.tradeProposals.unapply(proposal);

  for (const { monster_id, quantity, applied_quantity } of undone.viewer.removed) {
    const name = data.monster(monster_id)?.name.fr;
    console.log(name, `${applied_quantity} of ${quantity}`); // lo que volvió a tu misión
  }
}
```

La respuesta es la propuesta, con `viewer.applied` de nuevo en `false`. Si cambiaste tus cantidades entretanto, la anulación puede ser parcial: un monstruo recibido que ya usaste, o la cantidad máxima alcanzada. `viewer.clamped` vale entonces `true`, y `applied_quantity` dice lo que se movió de verdad.

Funciona aunque la propuesta se haya cancelado después. Si no, luego puedes volver a aplicarla, o cancelarla. Pasado el límite, en una propuesta que no aplicaste, o aplicada antes de que Metamob añadiera esta opción, la API responde `CONFLICT`: corrige entonces tus cantidades a mano. Como `apply()`, `unapply()` nunca se reintenta.

## Cancelar o rechazar

`tradeProposals.cancel()` cancela una propuesta que enviaste, o rechaza una que recibiste. Es posible mientras no hayas aplicado tu lado, aunque el otro jugador haya aplicado el suyo:

```ts
const proposal = await metamob.tradeProposals.cancel(57);

proposal.status; // "cancelled"
```

Una propuesta ya cancelada, o que ya aplicaste, responde `CONFLICT`. Como `apply()`, `cancel()` nunca se reintenta.

## Vigilar las nuevas propuestas

Consultada con regularidad con `since`, la lista da lo que ha llegado desde la última vez, por ejemplo para un bot que te avisa:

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

`read_at` sigue a `null` mientras el destinatario no haya abierto la propuesta en el sitio.

Para seguir también lo que cambia en las propuestas que ya están (una aplicación, una cancelación, una caducidad), pasa `updatedSince`: cada propuesta lleva `updated_at`, la fecha de su último cambio. Vuelve a llamar a la lista con el `updated_at` más reciente que hayas recibido:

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

La fecha dada está incluida: la última propuesta ya vista vuelve en la siguiente vuelta. Guarda los `id` ya tratados si ese duplicado te molesta.

## Límites y errores

- `apply()`, `unapply()` y `cancel()` responden `NOT_FOUND` para una propuesta que no existe o en la que no participas, y `CONFLICT` para una propuesta ya cancelada, ya aplicada por ti, o cuya misión tuya se eliminó.
- `create()` rechaza antes del envío una propuesta sin ningún monstruo, una cantidad fuera del rango de 1 a 99, un monstruo nombrado dos veces en el mismo lado, o más de 200 monstruos en un mismo lado.
- La API responde `BAD_REQUEST` para un monstruo que no está en la misión, para un monstruo del que das más ejemplares de los que tienes, o para dos misiones de tipos o servidores distintos, y `NOT_FOUND` para una misión que no existe o, en el caso de `sender_quest`, que no es tuya.
- `NOT_FOUND` para una propuesta que no existe o que no es tuya.
- `BAD_REQUEST` para una `quest` que no es una de tus misiones, y para un `direction` o un `status` que la API no conoce.
- Un identificador, una misión o una fecha no válidos se rechazan antes de enviarse.
- Las propuestas pertenecen a la cuenta de la clave. Nada de esto se guarda en caché por defecto.

<!-- exports:start -->
## Referencia

Cada export tiene su página en la [referencia](/reference/):

| Export | Para qué sirve |
| --- | --- |
| [`TradeProposals`](/reference/trade-proposals/) | Las propuestas de intercambio de la cuenta: las que enviaste y las que recibiste, en todas las misiones. |
| [`ApplyProposalOptions`](/reference/apply-proposal-options/) | Opciones de [`TradeProposals.apply`](/reference/trade-proposals/). |
| [`ConversationProposal`](/reference/conversation-proposal/) | Una propuesta de intercambio tal como aparece en una conversación, entre los mensajes. |
| [`NewTradeProposal`](/reference/new-trade-proposal/) | Lo que envía [`TradeProposals.create`](/reference/trade-proposals/). |
| [`ProposalMonster`](/reference/proposal-monster/) | Una cantidad de un monstruo en una propuesta de intercambio. |
| [`ProposalMonsterDetail`](/reference/proposal-monster-detail/) | Un monstruo que sale de tu misión o entra en ella con una propuesta de intercambio, con lo que posees de él ahora. |
| [`ProposalQuest`](/reference/proposal-quest/) | La misión de un lado de una propuesta de intercambio. |
| [`ProposalQuestTemplate`](/reference/proposal-quest-template/) | La plantilla de misión de una propuesta de intercambio: qué tipo de misión, en qué versión del juego. |
| [`ProposalViewer`](/reference/proposal-viewer/) | Tu lado de una propuesta de intercambio. |
| [`TradeProposal`](/reference/trade-proposal/) | Una propuesta de intercambio entre dos jugadores. |
| [`TradeProposalDetail`](/reference/trade-proposal-detail/) | Una propuesta de intercambio leída por separado, con tu lado. |
| [`TradeProposalListParams`](/reference/trade-proposal-list-params/) | Filtros de [`TradeProposals.list`](/reference/trade-proposals/). |
<!-- exports:end -->
