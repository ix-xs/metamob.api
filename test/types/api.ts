// Type-level tests, compiled by `npm run test:types`.

import {
  type Account,
  type ConversationItem,
  type GameVersionName,
  ListRequest,
  type MethodId,
  METHODS,
  Metamob,
  type Monster,
  type GameVersion,
  type MonsterDetail,
  type MonsterZone,
  type MonsterLike,
  type MonsterNameFr,
  type MarkAsReadResult,
  type OwnQuestMonster,
  type Page,
  type PublicQuest,
  type TradeProposal,
  type TradeProposalDetail,
  type QuestMonster,
  type ServerName,
  type TemplateHeader,
  type TemplateMonster,
  type TradeMatch,
  type ZoneNameEn,
  data,
} from "../../src/index.js";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
declare function expect<T extends true>(): T;
declare const metamob: Metamob;
declare const slug: string;

// The names known to the package are literal types.
expect<"Tofu Maléfique" extends MonsterNameFr ? true : false>();
expect<"Draconiros" extends ServerName ? true : false>();
expect<"Dofus Touch" extends GameVersionName ? true : false>();
expect<"Sufokia Bay" extends ZoneNameEn ? true : false>();
expect<string extends MonsterNameFr ? false : true>();

// A reference is an id, a known name, any other string, or an object with an id.
const references: MonsterLike[] = [21, "Tofu Maléfique", "A monster added to the game yesterday", { id: 21 }, {} as Monster];
void references;
// @ts-expect-error a boolean designates nothing
const wrong: MonsterLike = true;
void wrong;

export async function results() {
  expect<Equal<Awaited<ReturnType<typeof metamob.me>>, Account>>();
  expect<Equal<Awaited<ReturnType<typeof metamob.monsters.get>>, MonsterDetail>>();
  // Each version of the game has its own monsters and zones, named in five languages.
  const detail = await metamob.monsters.get("Tofu", { gameVersion: "Dofus Retro (1.29)" });
  expect<Equal<typeof detail.official_id, number | null>>();
  expect<Equal<typeof detail.game_version, GameVersion>>();
  expect<Equal<keyof typeof detail.name, "fr" | "en" | "es" | "pt" | "de">>();
  expect<Equal<(typeof detail.zones)[number], MonsterZone>>();
  const zones = await metamob.zones.list({ gameVersion: "Dofus Touch", officialId: 0 });
  expect<Equal<(typeof zones)[number]["game_version"], GameVersion>>();
  metamob.quests.monsters("a1b2c3d4", { status: "unowned" });
  const ownMonsters = await metamob.quests.monsters("a1b2c3d4");
  // @ts-expect-error a monster inside a quest belongs to the version of the quest
  void ownMonsters.items[0]?.game_version;

  // A list awaits to a page and iterates over items.
  const request = metamob.monsters.list();
  expect<Equal<typeof request, ListRequest<Monster>>>();
  const page = await request;
  expect<Equal<typeof page.items, Monster[]>>();
  expect<Equal<typeof page.total, number | undefined>>();
  for await (const monster of request) expect<Equal<typeof monster, Monster>>();
  expect<Equal<Awaited<ReturnType<typeof request.all>>, Monster[]>>();
  expect<Equal<Awaited<ReturnType<typeof request.first>>, Monster | undefined>>();
  expect<Equal<Awaited<ReturnType<typeof request.count>>, number | undefined>>();
  for await (const each of request.pages()) expect<typeof each extends Page<Monster> ? true : false>();

  // Some pages carry what the list belongs to.
  const template = await metamob.questTemplates.monsters({ questType: "ocre", gameVersion: "Dofus Touch" });
  expect<Equal<typeof template.template, TemplateHeader>>();
  expect<Equal<typeof template.items, TemplateMonster[]>>();
  const publicQuest = await metamob.users.quest("Ix-xs", slug);
  expect<Equal<typeof publicQuest.quest, PublicQuest>>();
  expect<Equal<typeof publicQuest.items, QuestMonster[]>>();
  const own = await metamob.quests.monsters(slug);
  expect<Equal<typeof own.slug, string>>();
  expect<Equal<typeof own.items, OwnQuestMonster[]>>();
  expect<Equal<(typeof own.items)[number]["trade_offer"], number | null>>();
  const matches = await metamob.quests.matches(slug);
  expect<Equal<typeof matches.items, TradeMatch[]>>();

  // A conversation item is told apart by `kind`.
  for await (const item of metamob.conversations.messages("Ix-xs")) {
    expect<Equal<typeof item, ConversationItem>>();
    if (item.kind === "message") item.content satisfies string;
    else item.monsters_given satisfies { monster_id: number; quantity: number }[];
  }
  const conversations = await metamob.conversations.list();
  expect<Equal<(typeof conversations.items)[number]["unread_count"], number>>();
  expect<Equal<Awaited<ReturnType<typeof metamob.conversations.markAsRead>>, MarkAsReadResult>>();

  // Proposals listed on their own have no `kind`.
  const proposals = metamob.tradeProposals.list({ direction: "received", since: new Date() });
  expect<Equal<typeof proposals, ListRequest<TradeProposal>>>();
  const proposal = await metamob.tradeProposals.get(57);
  expect<Equal<typeof proposal, TradeProposalDetail>>();
  expect<Equal<(typeof proposal.viewer.added)[number]["owned"], number | null>>();
  expect<Equal<typeof proposal.viewer.role, "sender" | "recipient">>();
  expect<Equal<typeof proposal.viewer.clamped, boolean | null>>();
  // @ts-expect-error what you own is on your side, not on the proposal
  void proposal.monsters_given[0]?.owned;
  expect<Equal<typeof proposal.status, "pending" | "half_applied" | "completed" | "cancelled">>();
  expect<Equal<typeof proposal.expires_at, string | null>>();
  metamob.tradeProposals.list({ status: "open" });

  // What Metamob opened to the account, and when an event last changed.
  const account = await metamob.me();
  expect<Equal<typeof account.features.messages_send, boolean>>();
  expect<Equal<(typeof account.features)["a_feature_to_come"], boolean>>();
  const unread = await metamob.unread();
  expect<Equal<typeof unread.unread_count, number>>();
  expect<Equal<typeof unread.has_priority_unread, boolean>>();
  const changed = await metamob.tradeProposals.list({ updatedSince: new Date() }).page();
  expect<Equal<(typeof changed.items)[number]["updated_at"], string>>();
  const event = await metamob.kralove.get(1);
  expect<Equal<typeof event.updated_at, string>>();
  // @ts-expect-error the deprecated fields are gone
  void proposal.server_id;

  // Sending answers what reading shows.
  const sent = await metamob.conversations.send("Ix-xs", "Salut !");
  expect<Equal<typeof sent.kind, "message">>();
  const made = await metamob.tradeProposals.create({ recipient: "Ix-xs", sender_quest: slug, recipient_quest: "e5f6a7b8", monsters_given: { "Tofu Maléfique": 1 } });
  expect<Equal<typeof made, TradeProposalDetail>>();

  // Applying and cancelling answer the same shape.
  const applied = await metamob.tradeProposals.apply(57, { allowPartial: true });
  expect<Equal<typeof applied, TradeProposalDetail>>();
  expect<Equal<(typeof applied.viewer.removed)[number]["applied_quantity"], number | undefined>>();
  expect<Equal<Awaited<ReturnType<typeof metamob.tradeProposals.cancel>>, TradeProposalDetail>>();
  const undone = await metamob.tradeProposals.unapply(57);
  expect<Equal<typeof undone.viewer.unapply_until, string | null>>();
  // @ts-expect-error the quest type is read from quest_template
  void proposal.quest_type;
}

export async function refused() {
  // @ts-expect-error a proposal says who it is for
  metamob.tradeProposals.create({ sender_quest: slug, recipient_quest: "e5f6a7b8", monsters_given: { Tofu: 1 } });
  // @ts-expect-error and which of their quests
  metamob.tradeProposals.create({ recipient: "Ix-xs", sender_quest: slug, monsters_given: { Tofu: 1 } });
  // @ts-expect-error allowPartial is a boolean
  metamob.tradeProposals.apply(57, { allowPartial: 1 });
  // @ts-expect-error a message is text
  metamob.conversations.send("Ix-xs", 42);
  // @ts-expect-error `direction` is received, sent or all
  metamob.tradeProposals.list({ direction: "inbox" });
  // @ts-expect-error `status` of a proposal takes four values, or `open`
  metamob.tradeProposals.list({ status: "accepted" });
  // @ts-expect-error `status` of your own quest takes five values
  metamob.quests.monsters(slug, { status: "missing" });
  // @ts-expect-error a public quest only shows what is wanted and offered
  metamob.users.quest("Ix-xs", slug, { status: "needed" });
  // @ts-expect-error `trade_mode` is 0 or 1
  await metamob.quests.update(slug, { trade_mode: 2 });
  // @ts-expect-error a quantity is a number
  await metamob.quests.setMonster(slug, "Tofu", "2");
  // @ts-expect-error unknown setting
  await metamob.quests.update(slug, { nickname: "x" });
  // @ts-expect-error unknown option of the client
  new Metamob({ api_key: "old spelling" });
  // @ts-expect-error unknown event
  metamob.on("quota", () => {});
  // @ts-expect-error unknown method in the cache options
  new Metamob({ cache: { methods: { "monsters.find": "1d" } } });
}

export function accepted() {
  // Three shapes for a batch of quantities.
  void metamob.quests.setMonsters(slug, [{ monster: "Tofu Maléfique", quantity: 1 }, { monster: 397, quantity: 0 }]);
  void metamob.quests.setMonsters(slug, { "Tofu Maléfique": 1 });
  void metamob.quests.setMonsters(slug, new Map<MonsterLike, number>([[397, 2]]));
  // Durations are numbers of milliseconds or strings with a unit.
  new Metamob({ timeout: 5000, cache: { ttl: "1d" }, rateLimit: { requests: 30, per: "1m" } });
  new Metamob("the key alone");
  // Every method id is a key of METHODS.
  const id: MethodId = "quests.setMonsters";
  METHODS[id].path satisfies string;
  // The embedded data answers without a promise.
  expect<Equal<ReturnType<typeof data.monster>, Monster | undefined>>();
  expect<Equal<ReturnType<typeof data.searchMonsters>, Monster[]>>();
}
