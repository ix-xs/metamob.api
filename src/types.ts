// The shapes the API answers with, under the API's own field names. Dates are ISO 8601 strings in UTC.

/** A name in the languages of the site. */
export interface LocalizedName {
  fr: string;
  en: string;
  es: string;
  pt: string;
  de: string;
}

/** A language the site is translated in. */
export type Language = "fr" | "en" | "es" | "pt" | "de";

/** A version of the game: Dofus (Unity), Dofus Retro (1.29) or Dofus Touch. */
export interface GameVersion {
  id: number;
  name: string;
}

/** A game server. */
export interface Server {
  id: number;
  name: string;
  /** Community of the server. */
  community: "World" | "France" | (string & {});
  game_version: GameVersion | null;
}

/** A kind of monster: 1 is a monster, 2 a boss, 3 an archmonster. */
export interface MonsterType {
  id: number;
  /** Lower-case names: `monstre`, `boss`, `archimonstre`. */
  name: LocalizedName;
}

/** A kind of quest as it appears inside a quest: Ochre (`ocre`) or Grofus (`dokille`). */
export interface QuestTypeRef {
  id: number;
  slug: string;
  name: LocalizedName;
}

/** A kind of quest as `questTypes` returns it, with its image. */
export interface QuestType extends QuestTypeRef {
  /** File name of the image. `urls.questTypeImage()` turns it into a URL. */
  image: string;
}

/** A quest template: the monsters to capture for one kind of quest in one version of the game. */
export interface QuestTemplate {
  id: number;
  quest_type: QuestTypeRef | null;
  game_version: GameVersion | null;
  /** Monsters the quest asks for. */
  monster_count: number;
  /** Steps of the quest. */
  step_count: number;
}

/** The template a quest follows, as it appears inside a quest. */
export interface QuestTemplateRef {
  id: number;
  /** Kind of the quest. Two quests can trade only when they share it, on the same server. */
  quest_type: QuestTypeRef;
  monster_count: number;
  step_count: number;
}

/** The base monster of an archmonster. */
export interface MonsterReference {
  id: number;
  /** Identifier of the monster in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
}

/** A monster, wherever it appears inside something else: a quest, a step. */
export interface MonsterBase {
  id: number;
  /**
   * Identifier of the monster in the game client: the DofusDB id for Dofus
   * (Unity), the one of the game data for Retro and Touch. Unique within a
   * version of the game only. `null` when unknown.
   */
  official_id: number | null;
  name: LocalizedName;
  /** File name of the image. `urls.monsterImage()` turns it into a URL. */
  image: string;
  level_min: number;
  level_max: number;
  type: MonsterType | null;
  /** For an archmonster, the monster it is the rare version of. */
  reference?: MonsterReference | undefined;
}

/**
 * A monster, with its version of the game. Each version has its own monsters:
 * the Tofu of Dofus Retro is not the Tofu of Dofus (Unity), it has its own id.
 */
export interface Monster extends MonsterBase {
  game_version: GameVersion;
}

/** A subzone as a monster or a quest names it: its id and name. */
export interface SubzoneRef {
  id: number;
  /** Identifier of the subzone in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
}

/** A zone of the game. Each version of the game has its own: there are three Amakna. */
export interface Zone {
  id: number;
  /** Identifier of the zone in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  game_version: GameVersion;
}

/** A subzone as a zone lists it. */
export interface ZoneSubzone extends SubzoneRef {
  game_version: GameVersion;
}

/** A zone with its subzones. */
export interface ZoneDetail extends Zone {
  subzones: ZoneSubzone[];
}

/** A subzone with the zone it belongs to. */
export interface Subzone extends ZoneSubzone {
  zone: Zone;
}

/** A zone where a monster lives, with the subzones concerned. It belongs to the version of the monster. */
export interface MonsterZone {
  id: number;
  /** Identifier of the zone in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  subzones: SubzoneRef[];
}

/** A monster with the places it lives in. */
export interface MonsterDetail extends Monster {
  /** Zones where the monster can be found, each with the subzones concerned. */
  zones: MonsterZone[];
}

/** A monster of a quest template, with the step it belongs to. */
export interface TemplateMonster extends Monster {
  step: number;
}

/** A Kralamoure event, as the list returns it. */
export interface KraloveEvent {
  id: number;
  /** ISO 8601 date in UTC. */
  event_datetime: string;
  description: string;
  /** `null` when the account was deleted for good, or when you and that user blocked each other. */
  creator: string | null;
  participants_count: number;
  character_count: number;
  messages_count: number;
  server: Server | null;
  /** Last change to the event itself, as an ISO 8601 date in UTC. Registrations and messages do not change it. */
  updated_at: string;
}

/** Someone taking part in a Kralamoure event. */
export interface KraloveParticipant {
  /** `null` when the account was deleted for good, or when you and that user blocked each other. */
  username: string | null;
  character_count: number;
}

/** A message posted on a Kralamoure event. */
export interface KraloveMessage {
  /** `null` when the account was deleted for good, or when you and that user blocked each other. */
  username: string | null;
  content: string;
  /** ISO 8601 date in UTC. */
  created_at: string;
}

/** A Kralamoure event with its participants and its messages. */
export interface KraloveEventDetail {
  id: number;
  /** ISO 8601 date in UTC. */
  event_datetime: string;
  description: string;
  /** `null` when the account was deleted for good, or when you and that user blocked each other. */
  creator: string | null;
  server: Server | null;
  /** Last change to the event itself, as an ISO 8601 date in UTC. Registrations and messages do not change it. */
  updated_at: string;
  participants: KraloveParticipant[];
  messages: KraloveMessage[];
}

/** The monster a user picked as their avatar. */
export interface Avatar {
  id: number;
  /** Identifier in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  image: string;
}

/** A user as a search or a trade match returns them. */
export interface UserSummary {
  username: string;
  avatar: Avatar | null;
  /** ISO 8601 date in UTC. */
  last_active: string;
}

/**
 * What sending is open to the account. Sending messages and trade proposals
 * is open to every account, so both are always `true`: the API keeps them for
 * the applications that read them. More may come.
 */
export interface AccountFeatures {
  /** `conversations.send()`. */
  messages_send: boolean;
  /** `tradeProposals.create()`. */
  trade_proposals_create: boolean;
  [feature: string]: boolean;
}

/** The account an API key belongs to. */
export interface Account extends UserSummary {
  bio: string;
  /** What sending is open to the account: always `true` for both now. */
  features: AccountFeatures;
}

/** How many messages wait unread on the account. */
export interface UnreadCount {
  /**
   * Unread messages received, trade proposals included, archived
   * conversations included: the sum of the `unread_count` of
   * `conversations.list()`.
   */
  unread_count: number;
  /** `true` when one of them was flagged as important by the Metamob team. */
  has_priority_unread: boolean;
}

/** What every quest carries, whoever looks at it. */
export interface QuestBase {
  /** Identifier of the quest, the one in the URL of its page. */
  slug: string;
  character_name: string;
  /** Step the character is at, from 1 to `step_count` of the quest template, `step_count + 1` once the quest is over. */
  current_step: number;
  /** How many times the quest is being done in parallel: the number of each monster to own. */
  parallel_quests: number;
  server: Server | null;
  quest_template: QuestTemplateRef;
}

/** A public quest in a profile. */
export interface PublicQuest extends QuestBase {}

/** A public quest in the list of a user's quests. */
export interface PublicQuestSummary extends QuestBase {
  /** Monsters the quest is looking for. */
  wanted_count: number;
  /** Monsters the quest offers. */
  offered_count: number;
}

/** The public profile of a user. */
export interface UserProfile extends Account {
  quests: PublicQuest[];
}

/** A monster of a quest, as anyone can see it. */
export interface QuestMonster extends MonsterBase {
  /** Step of the quest the monster belongs to. */
  step: number;
  /** How many the player owns. */
  quantity: number;
  /** How many the quest is really looking for in trades, after the player's trade settings. */
  want: number;
  /** How many the quest really offers in trades. Can be 0 even when the player owns spares. */
  offer: number;
}

/** One of your quests, as `quests.list()` returns it. */
export interface OwnQuest extends QuestBase {
  /** The "Show on my public profile" setting. A hidden quest still answers to your own key. */
  show_trades: boolean;
  is_favorite: boolean;
}

/** Trade filters of one kind of monster. */
export interface TypeFilter {
  /** Never offer this kind of monster. */
  never_offer: boolean;
  /** Never look for this kind of monster. */
  never_want: boolean;
}

/**
 * Trade filters by kind of monster, keyed by the id of the kind as a string:
 * `"1"` monsters, `"2"` bosses, `"3"` archmonsters.
 */
export type TypeFilters = Record<string, TypeFilter>;

/** The full settings of one of your quests. */
export interface QuestSettings extends OwnQuest {
  /** 0 is automatic, 1 is expert mode. */
  trade_mode: 0 | 1;
  /** Expert mode: offer a monster from this quantity up. `null` in automatic mode. */
  trade_offer_threshold: number | null;
  /** Expert mode: look for a monster up to this quantity. `null` in automatic mode. */
  trade_want_threshold: number | null;
  type_filters: TypeFilters;
}

/** What `quests.update()` can change. Every field is optional. */
export interface QuestUpdate {
  /** Name of the character, 200 characters at most. */
  character_name?: string | undefined;
  /** Quests done in parallel, from 1. The site sets the upper bound. */
  parallel_quests?: number | undefined;
  /** Step the character is at, from 1 to `step_count` of the quest template, `step_count + 1` once the quest is over. */
  current_step?: number | undefined;
  /** The "Show on my public profile" setting. */
  show_trades?: boolean | undefined;
  /** 0 is automatic, 1 is expert mode. */
  trade_mode?: 0 | 1 | undefined;
  /** Expert mode: offer a monster from this quantity up, 0 to 99. Only saved in expert mode. */
  trade_offer_threshold?: number | null | undefined;
  /** Expert mode: look for a monster up to this quantity, 0 to 99. Only saved in expert mode. */
  trade_want_threshold?: number | null | undefined;
  /** Never offer normal monsters. */
  never_offer_normal?: boolean | undefined;
  /** Never look for normal monsters. */
  never_want_normal?: boolean | undefined;
  /** Never offer bosses. */
  never_offer_boss?: boolean | undefined;
  /** Never look for bosses. */
  never_want_boss?: boolean | undefined;
  /** Never offer archmonsters. */
  never_offer_arch?: boolean | undefined;
  /** Never look for archmonsters. */
  never_want_arch?: boolean | undefined;
  /** The same filters, keyed by kind. Only what you list changes: `{ "3": { never_want: true } }`. */
  type_filters?: Record<string, Partial<TypeFilter>> | undefined;
}

/**
 * What `quests.update()` answers: the slug and only the fields you changed.
 * The `never_*` flags come back grouped in `type_filters`.
 */
export interface QuestUpdateResult {
  slug: string;
  character_name?: string;
  parallel_quests?: number;
  current_step?: number;
  show_trades?: boolean;
  trade_mode?: 0 | 1;
  trade_offer_threshold?: number | null;
  trade_want_threshold?: number | null;
  type_filters?: TypeFilters;
}

/** A monster of one of your quests, with its manual trade overrides. */
export interface OwnQuestMonster extends QuestMonster {
  /**
   * Manual override of the quantity offered. `null` means none: the value is
   * calculated. It is not the same as 0, which forces "offer nothing".
   */
  trade_offer: number | null;
  /** Manual override of the quantity wanted. `null` means none: the value is calculated. */
  trade_want: number | null;
}

/** What setting a quantity answers, for each monster. */
export interface MonsterQuantityResult {
  monster_id: number;
  quantity: number;
  owned: number;
  /** `owned - parallel_quests`: negative when some are missing, positive when there are spares. */
  status: number;
  /** How many the quest really offers after the trade mode, thresholds and overrides. */
  effective_offer: number;
  /** How many the quest really looks for after the trade mode, thresholds and overrides. */
  effective_want: number;
}

/** What `quests.setMonsters()` answers. */
export interface MonstersUpdateResult {
  updated_count: number;
  monsters: MonsterQuantityResult[];
}

/** A manual trade override. `null` hands a value back to the automatic calculation. */
export interface TradeOverride {
  /** Quantity to offer, from 0 to the quantity owned. */
  trade_offer?: number | null | undefined;
  /** Quantity to look for, from 0. */
  trade_want?: number | null | undefined;
}

/** What `quests.setTrade()` answers. */
export interface TradeOverrideResult {
  monster_id: number;
  trade_offer: number | null;
  trade_want: number | null;
  effective_offer: number;
  effective_want: number;
}

/** A monster one side of a match can give the other. */
export interface MatchMonster {
  id: number;
  /** Identifier in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  /** Quantity available for the trade. */
  available: number;
  /** Quantity needed. */
  needed: number;
  /** Whether what is available covers the whole need. */
  covers_need: boolean;
}

/** A trade partner for one of your quests. */
export interface TradeMatch {
  user: UserSummary;
  quest: { slug: string; character_name: string; parallel_quests: number };
  matches: {
    /** What they can give you. */
    they_have_you_want: MatchMonster[];
    /** What you can give them. */
    you_have_they_want: MatchMonster[];
  };
  /** How many different monsters you can give, plus how many you can receive. */
  match_score: number;
}

/** A monster in the progress of a quest by zone. */
export interface ZoneProgressMonster {
  id: number;
  /** Identifier in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  image: string;
  type: MonsterType | null;
  step: number;
  owned: number;
  required: number;
  /**
   * `validated`: a step already passed. `completed`: enough of them.
   * `incomplete`: some are missing.
   */
  status: "validated" | "completed" | "incomplete";
  offer: number;
  want: number;
}

/** The progress of a quest in one subzone. */
export interface SubzoneProgress {
  id: number;
  /** Identifier in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  completed: number;
  total: number;
  monsters: ZoneProgressMonster[];
}

/** The progress of a quest in one zone. */
export interface ZoneProgress {
  id: number;
  /** Identifier in the game client, unique within its version of the game. `null` when unknown. */
  official_id: number | null;
  name: LocalizedName;
  completed: number;
  total: number;
  /** Least advanced first, complete ones last. */
  subzones: SubzoneProgress[];
}

/** A conversation: one per correspondent. */
export interface Conversation {
  /** The correspondent. A deleted account stays readable here for 30 days while `users.get()` answers 404. */
  username: string;
  /** Visible messages, trade proposals included. */
  message_count: number;
  /** Messages received and not read yet, trade proposals included. */
  unread_count: number;
  /**
   * Whether a priority message from the Metamob staff is among the unread
   * ones: the site shows those in a golden popup.
   */
  has_priority_unread?: boolean;
  /** ISO 8601 date in UTC. */
  last_message_at: string;
}

/** A text message of a conversation. */
export interface ConversationMessage {
  kind: "message";
  id: number;
  content: string;
  sender: string;
  /** ISO 8601 date in UTC. */
  created_at: string;
  /** ISO 8601 date in UTC, or `null`. */
  read_at: string | null;
  /**
   * A priority message from the Metamob staff, which the site shows in a
   * golden popup until it is read. Only the staff can send one.
   */
  is_priority?: boolean;
}

/** A quantity of a monster in a trade proposal. `monsters.get()` or `data.monster()` gives the monster. */
export interface ProposalMonster {
  monster_id: number;
  quantity: number;
}

/** A monster that leaves or enters your quest with a trade proposal, with what you own of it now. */
export interface ProposalMonsterDetail extends ProposalMonster {
  /**
   * How many you own now in your quest the proposal is about, the trade included
   * once your side is applied. `null` when you have no quest of this kind on this server.
   */
  owned: number | null;
  /** In the answers of `apply()` and `unapply()` only: how many really moved, less than `quantity` when it was clamped. */
  applied_quantity?: number;
}

/** Your side of a trade proposal. */
export interface ProposalViewer {
  /** Whether you sent the proposal or received it. */
  role: "sender" | "recipient";
  /** You applied your side. */
  applied: boolean;
  /** `null` until you apply your side, then `true` when a quantity was reduced: to what you owned, or to the maximum quantity. */
  clamped: boolean | null;
  /**
   * Until when you can undo your side with `unapply()`, as an ISO 8601 date in
   * UTC: 2 hours after you applied it. `null` when you did not apply it, when
   * the deadline has passed, or when it cannot be undone automatically.
   */
  unapply_until: string | null;
  /** What leaves your quest. */
  removed: ProposalMonsterDetail[];
  /** What enters your quest. */
  added: ProposalMonsterDetail[];
}

/** The quest of one side of a trade proposal. */
export interface ProposalQuest {
  slug: string;
  /** The character doing the quest, when its owner gave one. */
  character_name: string | null;
}

/** The quest template of a trade proposal: which kind of quest, in which version of the game. */
export interface ProposalQuestTemplate {
  id: number;
  quest_type: QuestTypeRef;
}

/** A trade proposal between two players. */
export interface TradeProposal {
  id: number;
  /** Username of the player who proposed. */
  sender: string;
  /** Username of the player the proposal was made to. */
  recipient: string;
  /**
   * `pending`: nobody confirmed yet. `half_applied`: one side confirmed, see
   * `applications`. `completed`: both did. `cancelled`: cancelled or expired.
   */
  status: "pending" | "half_applied" | "completed" | "cancelled";
  /** The server the trade happens on. */
  server: Server | null;
  /** The kind of quest and the version of the game. `null` when the quest concerned was deleted. */
  quest_template: ProposalQuestTemplate | null;
  /** The quest of the sender, or `null` when it is not visible. */
  sender_quest: ProposalQuest | null;
  /** The quest of the recipient, or `null` when it is not visible. */
  recipient_quest: ProposalQuest | null;
  /** What the sender gives. If you are the recipient, this is what you receive. */
  monsters_given: ProposalMonster[];
  /** What the sender receives. If you are the recipient, this is what you give. */
  monsters_received: ProposalMonster[];
  /** Who confirmed their side. */
  applications: { username: string; created_at: string }[];
  /** ISO 8601 date in UTC, or `null`. */
  cancelled_at: string | null;
  /** Username of the player who cancelled it. `null` when it is not cancelled, or when it expired. */
  cancelled_by: string | null;
  /** ISO 8601 date in UTC. */
  created_at: string;
  /**
   * When it last changed, as an ISO 8601 date in UTC: created, applied,
   * unapplied, cancelled or expired. `updatedSince` of `tradeProposals.list()`
   * filters on it.
   */
  updated_at: string;
  /**
   * When a `pending` proposal will be cancelled on its own, as an ISO 8601
   * date in UTC, or `null` in every other state. A proposal nobody applied is
   * cancelled after 30 days, give or take a day.
   */
  expires_at: string | null;
  /** When the recipient read it, as an ISO 8601 date in UTC, or `null` while unread. */
  read_at: string | null;
}

/** A trade proposal read on its own, with your side of it. */
export interface TradeProposalDetail extends TradeProposal {
  /** Your side: your role, whether you applied it, and what leaves and enters your quest. */
  viewer: ProposalViewer;
}

/** A trade proposal as it appears in a conversation, among the messages. */
export interface ConversationProposal extends TradeProposal {
  kind: "proposal";
}

/** What a conversation is made of. `kind` tells the two apart. */
export type ConversationItem = ConversationMessage | ConversationProposal;

/** What marking a conversation as read answers. */
export interface MarkAsReadResult {
  /** How many messages were marked as read. 0 when there was nothing unread. */
  marked_count: number;
}
