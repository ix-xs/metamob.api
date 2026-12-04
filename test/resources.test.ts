import { describe, expect, it } from "vitest";
import { methods as CONFIG } from "../scripts/api.config.mjs";
import { METHODS, type Metamob, MetamobArgumentError, type MethodId } from "../src/index.js";
import { apiError, type Call, client, monsters, page } from "./helpers.js";

const SLUG = "a1b2c3d4";

const CASES: Record<MethodId, { run: (metamob: Metamob) => PromiseLike<unknown>; path: string; query?: string; body?: unknown }> = {
  "me.get": { run: (m) => m.me(), path: "/me" },
  "me.unread": { run: (m) => m.unread(), path: "/me/unread" },
  "gameVersions.list": { run: (m) => m.gameVersions.list(), path: "/game-versions" },
  "gameVersions.get": { run: (m) => m.gameVersions.get("Dofus Touch"), path: "/game-versions/3" },
  "servers.list": { run: (m) => m.servers.list(), path: "/servers" },
  "servers.get": { run: (m) => m.servers.get("draconiros"), path: "/servers/12" },
  "monsterTypes.list": { run: (m) => m.monsterTypes.list(), path: "/monster-types" },
  "monsterTypes.get": { run: (m) => m.monsterTypes.get("archmonster"), path: "/monster-types/3" },
  "questTypes.list": { run: (m) => m.questTypes.list(), path: "/quest-types" },
  "questTypes.get": { run: (m) => m.questTypes.get("dokille"), path: "/quest-types/2" },
  "questTemplates.list": { run: (m) => m.questTemplates.list(), path: "/quest-templates" },
  "questTemplates.monsters": { run: (m) => m.questTemplates.monsters({ questType: "ocre", gameVersion: "Dofus Touch" }, { step: 2, limit: 10, offset: 5 }), path: "/quest-templates/3", query: "?step=2&limit=10&offset=5" },
  "monsters.list": { run: (m) => m.monsters.list({ query: "tofu", type: "boss", limit: 20, offset: 40 }), path: "/monsters", query: "?q=tofu&type=2&limit=20&offset=40" },
  "monsters.get": { run: (m) => m.monsters.get("Tofu"), path: "/monsters/20" },
  "zones.list": { run: (m) => m.zones.list({ query: "ama" }), path: "/zones", query: "?q=ama" },
  "zones.get": { run: (m) => m.zones.get("Amakna"), path: "/zones/1" },
  "zones.subzones": { run: (m) => m.zones.subzones("Amakna", { query: "plaine" }), path: "/zones/1/subzones", query: "?q=plaine" },
  "zones.subzone": { run: (m) => m.zones.subzone("Champ des Ingalsse"), path: "/zones/1/subzones/31" },
  "zones.monsters": { run: (m) => m.zones.monsters(31), path: "/zones/1/subzones/31/monsters" },
  "kralove.list": { run: (m) => m.kralove.list({ server: "Draconiros", from: new Date("2026-01-27T23:30:00Z") }), path: "/kralove", query: "?server=12&from=2026-01-27" },
  "kralove.get": { run: (m) => m.kralove.get(42), path: "/kralove/42" },
  "users.search": { run: (m) => m.users.search("player", { server: 12, activeWithinDays: 30, limit: 10 }), path: "/users/search", query: "?q=player&server_id=12&active_within_days=30&limit=10" },
  "users.get": { run: (m) => m.users.get("Ix-xs"), path: "/users/Ix-xs" },
  "users.quests": { run: (m) => m.users.quests("Ix-xs"), path: "/users/Ix-xs/quests" },
  "users.quest": { run: (m) => m.users.quest("Ix-xs", SLUG, { status: "offered" }), path: `/users/Ix-xs/quests/${SLUG}`, query: "?status=offered" },
  "conversations.list": { run: (m) => m.conversations.list({ status: "archived", limit: 10, offset: 20 }), path: "/conversations", query: "?status=archived&limit=10&offset=20" },
  "conversations.messages": { run: (m) => m.conversations.messages("Ix-xs", { limit: 5, beforeId: 99 }), path: "/conversations/Ix-xs", query: "?limit=5&before_id=99" },
  "conversations.markAsRead": { run: (m) => m.conversations.markAsRead("Ix-xs"), path: "/conversations/Ix-xs/read" },
  "conversations.send": { run: (m) => m.conversations.send("Ix-xs", "Salut !"), path: "/conversations/Ix-xs/messages", body: { content: "Salut !" } },
  "tradeProposals.list": {
    run: (m) => m.tradeProposals.list({ direction: "received", status: "pending", quest: SLUG, since: new Date("2026-01-27T14:00:00Z"), updatedSince: "2026-01-28T09:00:00Z", limit: 20, beforeId: 77 }),
    path: "/trade-proposals",
    query: `?direction=received&status=pending&quest=${SLUG}&since=2026-01-27T14%3A00%3A00.000Z&updated_since=2026-01-28T09%3A00%3A00Z&limit=20&before_id=77`,
  },
  "tradeProposals.get": { run: (m) => m.tradeProposals.get(57), path: "/trade-proposals/57" },
  "tradeProposals.create": {
    run: (m) => m.tradeProposals.create({ recipient: "Ix-xs", sender_quest: SLUG, recipient_quest: "e5f6a7b8", monsters_given: { "20": 2 }, monsters_received: [{ monster: 472, quantity: 1 }] }),
    path: "/trade-proposals",
    body: { recipient: "Ix-xs", sender_quest: SLUG, recipient_quest: "e5f6a7b8", monsters_given: [{ monster_id: 20, quantity: 2 }], monsters_received: [{ monster_id: 472, quantity: 1 }] },
  },
  "tradeProposals.apply": { run: (m) => m.tradeProposals.apply(57, { allowPartial: true }), path: "/trade-proposals/57/apply", body: { allow_partial: true } },
  "tradeProposals.cancel": { run: (m) => m.tradeProposals.cancel({ id: 57 }), path: "/trade-proposals/57/cancel" },
  "tradeProposals.unapply": { run: (m) => m.tradeProposals.unapply("57"), path: "/trade-proposals/57/unapply" },
  "quests.list": { run: (m) => m.quests.list(), path: "/quests" },
  "quests.get": { run: (m) => m.quests.get(SLUG), path: `/quests/${SLUG}` },
  "quests.update": {
    run: (m) => m.quests.update(SLUG, { current_step: 12, show_trades: true, never_want_arch: true, never_offer_boss: false, trade_want_threshold: null, character_name: undefined }),
    path: `/quests/${SLUG}`,
    body: { current_step: 12, show_trades: true, never_want_arch: 1, never_offer_boss: 0, trade_want_threshold: null },
  },
  "quests.monsters": { run: (m) => m.quests.monsters(SLUG, { type: "archimonstre", status: "needed", trade: "manual", step: 4 }), path: `/quests/${SLUG}/monsters`, query: "?monster_type=3&status=needed&trade=manual&step=4" },
  "quests.setMonster": { run: (m) => m.quests.setMonster(SLUG, 20, 5), path: `/quests/${SLUG}/monsters/20`, body: { quantity: 5 } },
  "quests.setMonsters": { run: (m) => m.quests.setMonsters(SLUG, { "472": 0, "20": 3 }), path: `/quests/${SLUG}/monsters`, body: { monsters: [{ monster_id: 20, quantity: 3 }, { monster_id: 472, quantity: 0 }] } },
  "quests.setTrade": { run: (m) => m.quests.setTrade(SLUG, { id: 20 }, { trade_offer: 1, trade_want: null }), path: `/quests/${SLUG}/monsters/20/trade`, body: { trade_offer: 1, trade_want: null } },
  "quests.matches": { run: (m) => m.quests.matches(SLUG, { minParallelQuests: 3, onlyPossibleTrades: true, limit: 10 }), path: `/quests/${SLUG}/matches`, query: "?min_parallel_quests=3&only_possible_trades=1&limit=10" },
  "quests.zones": { run: (m) => m.quests.zones(SLUG, { zone: "Amakna", subzone: "Ingalsses' Fields", type: "monstre" }), path: `/quests/${SLUG}/zones`, query: "?zone_id=1&subzone_id=31&monster_type_id=1" },
};

const ANSWER = { data: { slug: SLUG, monsters: [], pagination: { total: 0, limit: 50, offset: 0 } }, pagination: { total: 0, limit: 50, offset: 0 } };

describe("every endpoint", () => {
  it("is described once in the config, the generated table and these cases", () => {
    const ids = CONFIG.map((method) => method.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(METHODS).sort()).toEqual([...ids].sort());
    expect(Object.keys(CASES).sort()).toEqual([...ids].sort());
  });

  for (const config of CONFIG) {
    it(`${config.id}: ${config.verb} ${config.path}`, async () => {
      const scenario = CASES[config.id as MethodId];
      const { metamob, calls } = client(ANSWER);
      await Promise.resolve(scenario.run(metamob)).catch((error: unknown) => {
        if (error instanceof MetamobArgumentError) throw error;
      });
      const call = calls[calls.length - 1] as Call;
      expect(call.method).toBe(config.verb);
      expect(call.path).toBe(scenario.path);
      expect(call.url.search).toBe(scenario.query ?? "");
      expect(call.body).toEqual(scenario.body);
      if (scenario.body !== undefined) expect(call.headers.get("content-type")).toBe("application/json");
      else expect(call.headers.get("content-type")).toBeNull();
      expect(METHODS[config.id as MethodId].scope).toBe(config.scope);
    });
  }
});

describe("names and ids", () => {
  it("takes an id, a numeric string, a name in any language or an object, at no extra request", async () => {
    const { metamob, calls } = client({ data: {} }, { cache: false });
    await metamob.monsters.get(472);
    await metamob.monsters.get("472");
    await metamob.monsters.get("Aboudbra le Porteur");
    await metamob.monsters.get("abounteous the generous");
    await metamob.monsters.get("ABUBANERO EL NARANJA");
    await metamob.monsters.get({ id: 472 });
    expect(calls.map((call) => call.path)).toEqual(Array(6).fill("/monsters/472"));
  });

  it("passes an id the package does not know straight to the API", async () => {
    const { metamob, calls } = client({ data: {} });
    await metamob.monsters.get(987_654);
    await metamob.servers.get(999);
    expect(calls.map((call) => call.path)).toEqual(["/monsters/987654", "/servers/999"]);
  });

  it("asks the API about a name the package does not know", async () => {
    const fresh = { ...monsters(1, 9001)[0]!, name: { fr: "Nouveau Monstre", en: "Brand New Monster", es: "Monstruo Nuevo" } };
    const { metamob, calls } = client((call) => (call.path === "/monsters" ? page([fresh]) : { data: fresh }));
    const found = await metamob.monsters.get("brand new monster");
    expect(found.id).toBe(9001);
    expect(calls.map((call) => call.path + call.url.search)).toEqual(["/monsters?q=brand%20new%20monster&limit=200", "/monsters/9001"]);
  });

  it("fails with suggestions when a name exists nowhere, before the real call", async () => {
    const { metamob, calls } = client(page([]));
    const error = (await metamob.quests.setMonster(SLUG, "Tofu Malefik", 1).catch((caught: unknown) => caught)) as MetamobArgumentError;
    expect(error).toBeInstanceOf(MetamobArgumentError);
    expect(error.code).toBe("UNKNOWN_NAME");
    expect(error.suggestions).toContain("Tofu Maléfique");
    expect(error.message).toContain('Did you mean "Tofu Maléfique"');
    expect(calls.every((call) => call.method === "GET")).toBe(true);

    await expect(metamob.servers.get("Draconiro")).rejects.toMatchObject({ code: "UNKNOWN_NAME", suggestions: ["Draconiros"] });
    await expect(metamob.zones.get("Amakn")).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
    await expect(metamob.monsterTypes.get("dragon")).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
    await expect(metamob.questTypes.get("emeraude")).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
    await expect(metamob.gameVersions.get("Dofus 3")).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
    await expect(metamob.questTemplates.monsters({ questType: "dokille", gameVersion: "Dofus Touch" })).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
  });

  it("refuses what cannot be a reference", async () => {
    const { metamob, calls } = client();
    await expect(metamob.monsters.get(0)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.monsters.get(1.5)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.monsters.get("   ")).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.monsters.get(null as never)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.questTemplates.monsters(-1)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.questTemplates.monsters("1" as never)).rejects.toBeInstanceOf(MetamobArgumentError);
    expect(calls).toHaveLength(0);
  });

  it("resolves a quest template from the cached list when it is newer than the package", async () => {
    const list = { data: [{ id: 5, quest_type: { id: 2, slug: "dokille", name: { fr: "Dokille", en: "Grofus", es: "Dosaurio" } }, game_version: { id: 3, name: "Dofus Touch" }, monster_count: 40, step_count: 8 }] };
    const { metamob, calls } = client((call) => (call.path === "/quest-templates" ? list : { data: { id: 5, monsters: [], pagination: { total: 0, limit: 50, offset: 0 } } }));
    await metamob.questTemplates.monsters({ questType: "dokille", gameVersion: "Dofus Touch" });
    expect(calls.map((call) => call.path)).toEqual(["/quest-templates", "/quest-templates/5"]);
    await expect(metamob.questTemplates.get(5)).resolves.toMatchObject({ monster_count: 40 });
    await expect(metamob.questTemplates.get(77)).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
  });

  it("finds the zone of a subzone, and takes it from the caller for a subzone it does not know", async () => {
    const { metamob, calls } = client((call) => (call.url.search ? { data: [{ id: 900, name: { fr: "Nouvelle Zone", en: "New Area", es: "Zona Nueva" } }] } : { data: {} }));
    await metamob.zones.subzone("Ingalsses' Fields");
    await metamob.zones.subzone(900, { zone: "Amakna" });
    await metamob.zones.monsters("New Area", { zone: 1 });
    expect(calls.map((call) => call.path + call.url.search)).toEqual(["/zones/1/subzones/31", "/zones/1/subzones/900", "/zones/1/subzones?q=New%20Area", "/zones/1/subzones/900/monsters"]);
    await expect(metamob.zones.subzone(900)).rejects.toThrow(/Pass the zone/);
    await expect(metamob.zones.subzone("Nowhere at all")).rejects.toMatchObject({ code: "UNKNOWN_NAME" });
  });
});

describe("argument checks", () => {
  it("refuses a search under 3 characters without spending a request", async () => {
    const { metamob, calls } = client();
    await expect(metamob.monsters.list({ query: "to" })).rejects.toThrow(/at least 3 characters/);
    await expect(metamob.users.search("ab")).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.zones.list({ query: " a " })).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.zones.subzones(1, { query: "" })).rejects.toBeInstanceOf(MetamobArgumentError);
    expect(calls).toHaveLength(0);
  });

  it("refuses empty slugs, usernames and bodies", async () => {
    const { metamob, calls } = client();
    await expect(metamob.quests.get("")).rejects.toThrow(/slug/);
    await expect(metamob.users.get("  ")).rejects.toThrow(/username/);
    await expect(metamob.users.quest("Ix-xs", "")).rejects.toThrow(/slug/);
    await expect(metamob.conversations.messages(undefined as never)).rejects.toThrow(/username/);
    await expect(metamob.quests.update(SLUG, {})).rejects.toThrow(/empty/);
    await expect(metamob.quests.update(SLUG, { current_step: undefined })).rejects.toThrow(/empty/);
    await expect(metamob.quests.update(SLUG, [] as never)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.quests.setMonsters(SLUG, [])).rejects.toThrow(/empty/);
    await expect(metamob.quests.setMonsters(SLUG, "Tofu" as never)).rejects.toBeInstanceOf(MetamobArgumentError);
    await expect(metamob.quests.setTrade(SLUG, 20, {})).rejects.toThrow(/trade_offer/);
    await expect(metamob.quests.setTrade(SLUG, 20, null as never)).rejects.toBeInstanceOf(MetamobArgumentError);
    expect(calls).toHaveLength(0);
  });

  it("refuses quantities that are not whole numbers from 0 up", async () => {
    const { metamob, calls } = client();
    for (const quantity of [-1, 1.5, Number.NaN, "3" as never]) await expect(metamob.quests.setMonster(SLUG, 20, quantity)).rejects.toThrow(/quantity/);
    await expect(metamob.quests.setMonsters(SLUG, [{ monster: 20, quantity: -2 }])).rejects.toThrow(/quantity/);
    await expect(metamob.quests.setTrade(SLUG, 20, { trade_offer: -1 })).rejects.toThrow(/trade_offer/);
    expect(calls).toHaveLength(0);
  });

  it("refuses dates and event ids it cannot send", async () => {
    const { metamob, calls } = client();
    await expect(metamob.kralove.list({ from: "27/01/2026" })).rejects.toThrow(/from/);
    await expect(metamob.kralove.list({ from: new Date("nope") })).rejects.toThrow(/from/);
    await expect(metamob.kralove.get("abc")).rejects.toThrow(/id/);
    expect(calls).toHaveLength(0);
  });
});

describe("trade proposals and conversations", () => {
  const proposal = (id: number) => ({ id, sender: "a", recipient: "b", status: "pending", server: null, quest_template: null, sender_quest: null, recipient_quest: null, monsters_given: [], monsters_received: [], applications: [], cancelled_at: null, cancelled_by: null, created_at: "2026-01-27T14:20:00Z", updated_at: "2026-01-27T14:20:00Z", expires_at: "2026-02-26T14:20:00Z", read_at: null });

  it("walks the proposals with the cursor of the API, the largest page first", async () => {
    const { metamob, calls } = client([
      { data: [proposal(9), proposal(8)], pagination: { has_more: true, next_before_id: 8 } },
      { data: [proposal(7)], pagination: { has_more: false, next_before_id: null } },
    ]);
    const all = await metamob.tradeProposals.list({ direction: "sent" }).all();
    expect(all.map((item) => item.id)).toEqual([9, 8, 7]);
    expect(calls.map((call) => call.url.search)).toEqual(["?direction=sent&limit=50", "?direction=sent&limit=50&before_id=8"]);
  });

  it("sends a date written by hand as it is, and refuses one the API would reject", async () => {
    const { metamob, calls } = client({ data: [], pagination: { has_more: false, next_before_id: null } });
    await metamob.tradeProposals.list({ since: "2026-01-27T16:00:00+02:00" });
    expect(calls[0]!.url.searchParams.get("since")).toBe("2026-01-27T16:00:00+02:00");
    for (const since of ["2026-01-27", "27/01/2026 14:00", "2026-01-27T14:00:00", new Date("nope")]) {
      await expect(metamob.tradeProposals.list({ since }).page()).rejects.toThrow(/since/);
      await expect(metamob.tradeProposals.list({ updatedSince: since }).page()).rejects.toThrow(/updatedSince/);
    }
    await expect(metamob.tradeProposals.list({ quest: " " }).page()).rejects.toThrow(/quest/);
    expect(calls).toHaveLength(1);
  });

  it("reads one proposal from its id, its digits or the proposal itself", async () => {
    const { metamob, calls } = client({ data: proposal(57) });
    await metamob.tradeProposals.get(57);
    await metamob.tradeProposals.get("57");
    await metamob.tradeProposals.get({ id: 57 });
    expect(calls.map((call) => call.path)).toEqual(Array(3).fill("/trade-proposals/57"));
    for (const id of [0, -1, 1.5, "abc", null as never]) await expect(metamob.tradeProposals.get(id)).rejects.toThrow(/trade proposal/);
    expect(calls).toHaveLength(3);
  });

  it("marks a conversation as read with a POST and no body, and drops what was cached for the account", async () => {
    let unread = 2;
    const { metamob, calls } = client((call) => {
      if (call.method === "POST") {
        const marked = unread;
        unread = 0;
        return { data: { marked_count: marked } };
      }
      return { data: [{ username: "Ix-xs", message_count: 3, unread_count: unread, last_message_at: "2026-01-27T14:22:00Z" }], pagination: { total: 1, limit: 50, offset: 0 } };
    }, { cache: { methods: { "conversations.list": "1h" } } });
    expect((await metamob.conversations.list()).items[0]!.unread_count).toBe(2);
    expect(await metamob.conversations.markAsRead(" Ix-xs ")).toEqual({ marked_count: 2 });
    expect((await metamob.conversations.list()).items[0]!.unread_count).toBe(0);
    const post = calls.find((call) => call.method === "POST")!;
    expect(post.path).toBe("/conversations/Ix-xs/read");
    expect(post.body).toBeUndefined();
    expect(calls.filter((call) => call.method === "GET")).toHaveLength(2);
    await expect(metamob.conversations.markAsRead("")).rejects.toThrow(/username/);
  });
});

describe("sending messages and proposals", () => {
  const message = { kind: "message", id: 8123, content: "Salut !", sender: "Ix-xs", created_at: "2026-01-27T14:22:00Z", read_at: null };

  it("sends a message as it is written, and refuses an empty or too long one before any request", async () => {
    const { metamob, calls } = client({ data: message });
    expect(await metamob.conversations.send(" Ix-xs ", "  Salut !\n")).toEqual(message);
    expect(calls[0]!.body).toEqual({ content: "  Salut !\n" });
    expect(calls[0]!.headers.get("content-type")).toBe("application/json");
    await expect(metamob.conversations.send("Ix-xs", "  ")).rejects.toThrow(/content/);
    await expect(metamob.conversations.send("Ix-xs", "x".repeat(1001))).rejects.toThrow(/1001 characters/);
    // Characters, not UTF-16 units: an emoji counts for one.
    await metamob.conversations.send("Ix-xs", "😀".repeat(1000));
    expect(calls).toHaveLength(2);
  });

  it("never sends a message twice, whatever the failure", async () => {
    for (const failure of [apiError(503, "down"), apiError(502, "bad gateway"), apiError(429, "Slow down", { "retry-after": "0.01" })]) {
      const { metamob, calls } = client([failure, { data: message }], { retry: { attempts: 3, delay: 1, maxDelay: 1000 } });
      await expect(metamob.conversations.send("Ix-xs", "Salut !")).rejects.toMatchObject({ status: failure.status });
      expect(calls).toHaveLength(1);
    }
    const network = client([() => Promise.reject(new TypeError("fetch failed")), { data: message }]);
    await expect(network.metamob.conversations.send("Ix-xs", "Salut !")).rejects.toMatchObject({ code: "NETWORK" });
    expect(network.calls).toHaveLength(1);
  });

  it("keeps retrying the other writes", async () => {
    const { metamob, calls } = client([apiError(503, "down"), { data: { marked_count: 0 } }]);
    await metamob.conversations.markAsRead("Ix-xs");
    expect(calls).toHaveLength(2);
  });

  it("says FORBIDDEN when sending is not opened for the account", async () => {
    const { metamob } = client(apiError(403, "Sending is not enabled for this account"));
    await expect(metamob.conversations.send("Ix-xs", "Salut !")).rejects.toMatchObject({ code: "FORBIDDEN", message: expect.stringContaining("not enabled") });
  });

  it("builds a proposal from names, and refuses what the API would before sending it", async () => {
    const proposal = { id: 58, sender: "Ix-xs", recipient: "Other", status: "pending" };
    const viewer = { role: "sender", applied: false, clamped: null, removed: [{ monster_id: 20, quantity: 1, owned: 3 }], added: [] };
    const { metamob, calls } = client((call) => (call.method === "GET" ? { data: { slug: SLUG, quest_template: { id: 1 } } } : { data: proposal, viewer }));
    expect(await metamob.tradeProposals.create({ recipient: "Other", sender_quest: SLUG, recipient_quest: "e5f6a7b8", monsters_given: new Map([["Tofu", 1]]) })).toEqual({ ...proposal, viewer });
    // "Tofu" is a monster in each version: the quest says which one.
    expect(calls[0]!.path).toBe(`/quests/${SLUG}`);
    expect(calls[1]!.body).toEqual({ recipient: "Other", sender_quest: SLUG, recipient_quest: "e5f6a7b8", monsters_given: [{ monster_id: 20, quantity: 1 }], monsters_received: [] });

    const base = { recipient: "Other", sender_quest: SLUG, recipient_quest: "e5f6a7b8" };
    await expect(metamob.tradeProposals.create(base)).rejects.toThrow(/at least one monster/);
    await expect(metamob.tradeProposals.create({ ...base, monsters_given: {} })).rejects.toThrow(/at least one monster/);
    await expect(metamob.tradeProposals.create({ ...base, monsters_given: { Tofu: 0 } })).rejects.toThrow(/from 1 to 99/);
    await expect(metamob.tradeProposals.create({ ...base, monsters_given: { Tofu: 100 } })).rejects.toThrow(/from 1 to 99/);
    await expect(metamob.tradeProposals.create({ ...base, monsters_given: [{ monster: "Tofu", quantity: 1 }, { monster: 20, quantity: 2 }] })).rejects.toThrow(/twice/);
    await expect(metamob.tradeProposals.create({ ...base, monsters_given: monsters(201).map((m) => ({ monster: m.id, quantity: 1 })) })).rejects.toThrow(/201 monsters/);
    await expect(metamob.tradeProposals.create({ ...base, sender_quest: " " , monsters_given: { Tofu: 1 } })).rejects.toThrow(/sender_quest/);
    await expect(metamob.tradeProposals.create({ ...base, recipient: "", monsters_given: { Tofu: 1 } })).rejects.toThrow(/recipient/);
    await expect(metamob.tradeProposals.create({ ...base, recipient_quest: undefined as never, monsters_given: { Tofu: 1 } })).rejects.toThrow(/recipient_quest/);
    expect(calls.filter((call) => call.method === "POST")).toHaveLength(1);
  });

  it("never sends a proposal twice", async () => {
    const { metamob, calls } = client((call) => (call.method === "GET" ? { data: { slug: SLUG, quest_template: { id: 1 } } } : apiError(504, "timeout")));
    await expect(metamob.tradeProposals.create({ recipient: "Other", sender_quest: SLUG, recipient_quest: "e5f6a7b8", monsters_given: { Tofu: 1 } })).rejects.toMatchObject({ status: 504 });
    expect(calls.filter((call) => call.method === "POST")).toHaveLength(1);
  });
});

describe("one bestiary per version of the game", () => {
  it("filters monsters and zones by version and by their id in the game client", async () => {
    const { metamob, calls } = client((call) => (call.path === "/zones" ? { data: [] } : page([])));
    await metamob.monsters.list({ gameVersion: "Dofus Retro (1.29)", officialId: 98 });
    await metamob.zones.list({ gameVersion: "Dofus Touch", officialId: 0 });
    expect(calls.map((call) => call.path + call.url.search)).toEqual(["/monsters?game_version=2&official_id=98", "/zones?game_version=3&official_id=0"]);
    expect(() => metamob.monsters.list({ officialId: -1 })).not.toThrow();
    await expect(metamob.monsters.list({ officialId: -1 })).rejects.toThrow(/officialId/);
  });

  it("asks a quest for the monsters you own none of, or not enough of", async () => {
    const { metamob, calls } = client(ANSWER);
    await metamob.quests.monsters(SLUG, { status: "unowned" });
    await metamob.quests.monsters(SLUG, { status: "insufficient" });
    expect(calls.map((call) => call.url.search)).toEqual(["?status=unowned", "?status=insufficient"]);
  });
});

describe("proposals still going", () => {
  it("asks for the open ones, pending and half applied", async () => {
    const { metamob, calls } = client({ data: [], pagination: { has_more: false, next_before_id: null } });
    await metamob.tradeProposals.list({ status: "open" });
    expect(calls[0]?.url.search).toBe("?status=open");
  });
});

describe("applying and cancelling proposals", () => {
  const proposal = { id: 57, sender: "Other", recipient: "Ix-xs", status: "half_applied" };
  const viewer = { role: "recipient", applied: true, clamped: false, removed: [], added: [{ monster_id: 20, quantity: 1, owned: 2, applied_quantity: 1 }] };

  it("puts your side of a proposal next to it", async () => {
    const { metamob } = client({ data: proposal, viewer });
    const read = await metamob.tradeProposals.get(57);
    expect(read).toEqual({ ...proposal, viewer });
    expect(read.viewer.added[0]?.owned).toBe(2);
  });

  it("applies without allowing a partial trade unless asked", async () => {
    const { metamob, calls } = client([{ data: proposal, viewer }, { data: proposal, viewer }]);
    await metamob.tradeProposals.apply(57);
    await metamob.tradeProposals.apply("57", { allowPartial: true });
    expect(calls.map((call) => call.body)).toEqual([{ allow_partial: false }, { allow_partial: true }]);
    await expect(metamob.tradeProposals.apply(57, { allowPartial: "yes" as never })).rejects.toThrow(/allowPartial/);
    await expect(metamob.tradeProposals.apply(0)).rejects.toThrow(/trade proposal/);
    expect(calls).toHaveLength(2);
  });

  it("says CONFLICT when the API refuses to apply or cancel", async () => {
    const { metamob } = client([apiError(409, "already applied by you"), apiError(409, "already cancelled")]);
    await expect(metamob.tradeProposals.apply(57)).rejects.toMatchObject({ code: "CONFLICT", status: 409, message: expect.stringContaining("already applied") });
    await expect(metamob.tradeProposals.cancel(57)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("never applies, undoes or cancels twice", async () => {
    const { metamob, calls } = client([apiError(503, "down"), apiError(503, "down"), apiError(503, "down"), { data: proposal, viewer }]);
    await expect(metamob.tradeProposals.apply(57)).rejects.toMatchObject({ status: 503 });
    await expect(metamob.tradeProposals.unapply(57)).rejects.toMatchObject({ status: 503 });
    await expect(metamob.tradeProposals.cancel(57)).rejects.toMatchObject({ status: 503 });
    expect(calls).toHaveLength(3);
  });

  it("undoes your side, and says CONFLICT past the deadline", async () => {
    const undone = { ...viewer, applied: false, clamped: false, unapply_until: null };
    const { metamob, calls } = client([{ data: proposal, viewer: undone }, apiError(409, "Trade proposal not applied by you")]);
    expect((await metamob.tradeProposals.unapply(57)).viewer.applied).toBe(false);
    expect(calls[0]?.body).toBeUndefined();
    await expect(metamob.tradeProposals.unapply(57)).rejects.toMatchObject({ code: "CONFLICT", status: 409 });
  });
});

describe("quests", () => {
  it("refuses a threshold out of 0 to 99, which the API would drop without a word", async () => {
    const { metamob, calls } = client({ data: { slug: SLUG } });
    for (const bad of [100, -1, 2.5, "3"]) {
      await expect(metamob.quests.update(SLUG, { current_step: 1, trade_offer_threshold: bad as number })).rejects.toThrow(/trade_offer_threshold/);
    }
    await expect(metamob.quests.update(SLUG, { trade_want_threshold: 100 })).rejects.toThrow(/trade_want_threshold/);
    expect(calls).toHaveLength(0);
    await metamob.quests.update(SLUG, { trade_offer_threshold: 99, trade_want_threshold: null });
    expect(calls[0]!.body).toEqual({ trade_offer_threshold: 99, trade_want_threshold: null });
  });

  it("accepts quantities as a list, an object or a Map, and keeps the last value of a monster given twice", async () => {
    const answer = { data: { updated_count: 2, monsters: [] } };
    const expected = { monsters: [{ monster_id: 20, quantity: 4 }, { monster_id: 472, quantity: 1 }] };
    for (const quantities of [
      [
        { monster: "Tofu", quantity: 9 },
        { monster: 472, quantity: 1 },
        { monster: 20, quantity: 4 },
      ],
      new Map<string | number, number>([
        ["Tofu", 4],
        [472, 1],
      ]),
    ]) {
      const { metamob, calls } = client((call) => (call.method === "GET" ? { data: { slug: SLUG, quest_template: { id: 1 } } } : answer));
      await metamob.quests.setMonsters(SLUG, quantities);
      expect(calls.find((call) => call.method === "PATCH")!.body).toEqual(expected);
    }
  });

  it("splits more than 200 monsters across requests and merges the answers", async () => {
    const { metamob, calls } = client((call) => {
      const sent = (call.body as { monsters: { monster_id: number; quantity: number }[] }).monsters;
      return { data: { updated_count: sent.length, monsters: sent.map((entry) => ({ ...entry, owned: entry.quantity, status: 0, effective_offer: 0, effective_want: 0 })) } };
    });
    const quantities = Array.from({ length: 450 }, (_, index) => ({ monster: index + 1, quantity: index % 5 }));
    const result = await metamob.quests.setMonsters(SLUG, quantities);
    expect(calls.map((call) => (call.body as { monsters: unknown[] }).monsters.length)).toEqual([200, 200, 50]);
    expect(result.updated_count).toBe(450);
    expect(result.monsters).toHaveLength(450);
    expect(result.monsters[449]).toMatchObject({ monster_id: 450, quantity: 4 });
  });

  it("asks the quest which monster is meant when a name is shared across versions of the game", async () => {
    const { metamob, calls } = client((call) => (call.method === "GET" ? { data: { slug: SLUG, quest_template: { id: 3 } } } : { data: {} }));
    await metamob.quests.setMonster(SLUG, "Crognan le Barbare", 1);
    // Template 3 is Dofus Touch, where the archmonster is #725, not #416.
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([`GET /quests/${SLUG}`, `PATCH /quests/${SLUG}/monsters/725`]);

    await metamob.quests.setTrade(SLUG, "Crognan le Barbare", { trade_offer: 0 });
    await metamob.quests.setMonster(SLUG, "Tofu", 1);
    await metamob.quests.setMonster(SLUG, 416, 1);
    // Each version has its own Tofu: the one of Dofus Touch is #1887.
    expect(calls.slice(2).map((call) => `${call.method} ${call.path}`)).toEqual([`PATCH /quests/${SLUG}/monsters/725/trade`, `PATCH /quests/${SLUG}/monsters/1887`, `PATCH /quests/${SLUG}/monsters/416`]);

    await metamob.quests.setMonster("other", "Crognan le Barbare", 1, { apiKey: "their-key" });
    expect(calls[calls.length - 2]!.headers.get("authorization")).toBe("Bearer their-key");
  });

  it("does not remember a quest look-up that failed", async () => {
    let fail = true;
    const { metamob, calls } = client((call) => {
      if (call.method === "GET" && fail) return new Response(JSON.stringify({ messages: { error: "Quest not found" } }), { status: 404 });
      return call.method === "GET" ? { data: { quest_template: { id: 1 } } } : { data: {} };
    });
    await expect(metamob.quests.setMonster(SLUG, "Crognan le Barbare", 1)).rejects.toMatchObject({ code: "NOT_FOUND" });
    fail = false;
    await metamob.quests.setMonster(SLUG, "Crognan le Barbare", 1);
    expect(calls[calls.length - 1]!.path).toBe(`/quests/${SLUG}/monsters/416`);
  });

  it("hands both trade values back to the calculation with resetTrade", async () => {
    const { metamob, calls } = client((call) => (call.method === "GET" ? { data: { slug: SLUG, quest_template: { id: 1 } } } : { data: {} }));
    await metamob.quests.resetTrade(SLUG, "Tofu");
    expect(calls[1]!.body).toEqual({ trade_offer: null, trade_want: null });
    await metamob.quests.setTrade(SLUG, "Tofu", { trade_want: 0 });
    expect(calls[2]!.body).toEqual({ trade_want: 0 });
  });

  it("writes onlyPossibleTrades as 1 or 0 and leaves it out when unset", async () => {
    const { metamob, calls } = client(page([]));
    await metamob.quests.matches(SLUG, { onlyPossibleTrades: false });
    await metamob.quests.matches(SLUG);
    expect(calls.map((call) => call.url.search)).toEqual(["?only_possible_trades=0", ""]);
  });
});

describe("other resources", () => {
  it("reads Kralamoure ids as numbers even when the API writes strings, and keeps null usernames", async () => {
    const { metamob } = client((call) =>
      call.path === "/kralove"
        ? { data: [{ id: "2185", creator: null, server: null }] }
        : { data: { id: "2185", creator: null, participants: [{ username: null, character_count: 2 }], messages: [] } },
    );
    const [event] = await metamob.kralove.list({ from: "2026-01-01" });
    expect(event).toMatchObject({ id: 2185, creator: null });
    const detail = await metamob.kralove.get({ id: 2185 });
    expect(detail.id).toBe(2185);
    expect(detail.participants[0]!.username).toBeNull();
  });

  it("encodes usernames and slugs in the path", async () => {
    const { metamob, calls } = client({ data: {} });
    await metamob.users.get("a b/c");
    await metamob.quests.get("x?y");
    expect(calls.map((call) => call.url.pathname)).toEqual(["/api/v1/users/a%20b%2Fc", "/api/v1/quests/x%3Fy"]);
  });

  it("offers search as a shorthand of list", async () => {
    const { metamob, calls } = client(page([]));
    await metamob.monsters.search("dragon", { type: "boss" });
    expect(calls[0]!.url.search).toBe("?q=dragon&type=2");
  });
});
