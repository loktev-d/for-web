import {
  For,
  Match,
  Show,
  Switch,
  createMemo,
  createSignal,
  onMount,
  useContext,
} from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";

import type { Channel, Emoji, Server } from "@stoat/lib";

import { EmojiContextMenu } from "@revolt/app/menus/EmojiContextMenu";
import { useClient } from "@revolt/client";
import { debounce, useDevice } from "@revolt/common";
import {
  UNICODE_EMOJI_PACK_PUA,
  UnicodeEmoji,
  isRegionalIndicator,
} from "@revolt/markdown/emoji/UnicodeEmoji";
import { UNICODE_ZWNJ } from "@revolt/markdown/emoji/util";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui/components/utils";
import {
  EMOJI_LIST,
  EMOJI_SET,
  getEmojiByShorthand,
  isCustomEmoji,
} from "@revolt/ui/emojis";

import { CompositionMediaPickerContext } from "./CompositionMediaPicker";

/**
 * zz: emoji picker from the Overlays mockup: a section rail on the left,
 * search on top, an 8-column grid of 36px cells and a preview strip with a
 * favourite toggle at the bottom
 */

type Entry =
  | {
      /** custom emoji */
      t: "custom";
      emoji: Emoji;
    }
  | {
      /** unicode emoji */
      t: "unicode";
      name: string;
      text: string;
    };

type Section = {
  id: string;
  title: string;
  /** material symbol for the rail */
  symbol?: string;
  fill?: boolean;
  /** server sections show the server icon in the rail */
  server?: Server;
  entries: Entry[];
};

/**
 * The bundled emoji list is in Gboard order; these are the first emoji of
 * each group
 */
const GROUPS: { id: string; first: string; symbol: string }[] = [
  { id: "smileys", first: "😀", symbol: "emoji_emotions" },
  { id: "people", first: "🫂", symbol: "emoji_people" },
  { id: "nature", first: "💐", symbol: "emoji_nature" },
  { id: "food", first: "🍓", symbol: "emoji_food_beverage" },
  { id: "travel", first: "🛑", symbol: "emoji_transportation" },
  { id: "activities", first: "🎈", symbol: "emoji_events" },
  { id: "objects", first: "📱", symbol: "emoji_objects" },
  { id: "symbols", first: "🔴", symbol: "emoji_symbols" },
  { id: "flags", first: "🇦", symbol: "emoji_flags" },
];

/**
 * Emoji list cut into the groups above (computed once)
 */
const GROUPED = (() => {
  const starts = GROUPS.map((g) =>
    EMOJI_LIST.findIndex((e) => e.emoji === g.first),
  );
  return GROUPS.map((g, i) => {
    const start = starts[i] < 0 ? 0 : starts[i];
    const next = starts.slice(i + 1).find((s) => s > start);
    return {
      id: g.id,
      symbol: g.symbol,
      list: EMOJI_LIST.slice(start, next ?? EMOJI_LIST.length),
    };
  }).filter((g) => g.list.length);
})();

const unicodeEntry = (e: { emoji: string; shorthands: string[] }): Entry => ({
  t: "unicode",
  name: e.shorthands[0],
  text: e.emoji,
});

const entryId = (e: Entry) => (e.t === "custom" ? e.emoji.id : e.name);

/** cell pitch: 36px cell + 2px gap */
const CELL = 38;

export function EmojiPicker(props: { channel?: Channel }) {
  const client = useClient();
  const { favourites, ordering, settings } = useState();
  const { isMobile } = useDevice();
  const { onTextReplacement } = useContext(CompositionMediaPickerContext);
  const { t } = useLingui();

  const [filter, setFilter] = createSignal("");
  const [hovered, setHovered] = createSignal<Entry>();
  const [active, setActive] = createSignal<string>();

  let list!: HTMLDivElement;
  let search!: HTMLInputElement;

  onMount(() => {
    if (!isMobile) search.focus();
  });

  const groupTitles: Record<string, string> = {
    smileys: t`Smileys`,
    people: t`People`,
    nature: t`Nature`,
    food: t`Food`,
    travel: t`Travel`,
    activities: t`Activities`,
    objects: t`Objects`,
    symbols: t`Symbols`,
    flags: t`Flags`,
  };

  // emoji from other servers need permission
  const servers = createMemo(() =>
    props.channel?.server && !props.channel.havePermission("UseExternalEmojis")
      ? [props.channel.server]
      : ordering.orderedServers(client()),
  );

  /** turn a stored id (custom id or shorthand) into an entry */
  const resolve = (id: string): Entry | undefined => {
    if (isCustomEmoji(id)) {
      const emoji = client().emojis.get(id);
      return emoji ? { t: "custom", emoji } : undefined;
    }
    const ed = getEmojiByShorthand(id);
    return ed ? unicodeEntry(ed) : undefined;
  };

  const favSet = createMemo(() => new Set(favourites.emojis()));

  const sections = createMemo<Section[]>(() => {
    const out: Section[] = [];

    const fav = favourites
      .emojis()
      .map(resolve)
      .filter((e): e is Entry => !!e);
    if (fav.length)
      out.push({
        id: "favourites",
        title: t`Favourites`,
        symbol: "star",
        fill: true,
        entries: fav,
      });

    const top = favourites
      .topEmoji(16)
      .map(resolve)
      .filter((e): e is Entry => !!e);
    if (top.length)
      out.push({
        id: "top",
        title: t`Frequently Used`,
        symbol: "history",
        entries: top,
      });

    for (const server of servers()) {
      if (!server.emojis.length) continue;
      out.push({
        id: `server:${server.id}`,
        title: server.name,
        server,
        entries: server.emojis.map((emoji) => ({ t: "custom", emoji })),
      });
    }

    for (const group of GROUPED) {
      out.push({
        id: group.id,
        title: groupTitles[group.id],
        symbol: group.symbol,
        entries: group.list.map(unicodeEntry),
      });
    }

    return out;
  });

  const results = createMemo<Entry[]>(() => {
    const q = filter().trim().toLowerCase();
    if (!q) return [];
    return [
      ...servers().flatMap((server) =>
        server.emojis
          .filter((emoji) => emoji.name.toLowerCase().includes(q))
          .map((emoji) => ({ t: "custom", emoji }) as Entry),
      ),
      ...EMOJI_SET.filter((ed) =>
        ed.shorthands.some((sh) => sh.toLowerCase().includes(q)),
      ).map(unicodeEntry),
    ];
  });

  /** entry shown in the preview strip */
  const preview = () =>
    hovered() ??
    (filter() ? results()[0] : sections()[0]?.entries[0]) ??
    undefined;

  const recordUse = debounce((id: string) => favourites.recordUse(id), 1000);

  function pick(entry: Entry, e: MouseEvent) {
    // alt-click toggles the favourite, as before
    if (e.altKey) {
      favourites.toggleEmoji(entryId(entry));
      return;
    }

    if (entry.t === "custom") {
      onTextReplacement(`:${entry.emoji.id}:`);
    } else {
      onTextReplacement(
        `${UNICODE_EMOJI_PACK_PUA[settings.getValue("appearance:unicode_emoji")!] ?? ""}${isRegionalIndicator(entry.text) ? UNICODE_ZWNJ + entry.text : entry.text}`,
      );
    }

    recordUse(entryId(entry));
  }

  function jumpTo(id: string) {
    setFilter("");
    // let the sections render again after clearing the search
    queueMicrotask(() => {
      const el = list.querySelector<HTMLElement>(
        `[data-section="${CSS.escape(id)}"]`,
      );
      if (el) list.scrollTop = el.offsetTop - list.offsetTop;
      setActive(id);
    });
  }

  /** highlight the rail item of the section at the top of the list */
  function onScroll() {
    let current: string | undefined;
    for (const el of list.querySelectorAll<HTMLElement>("[data-section]")) {
      if (el.offsetTop - list.offsetTop <= list.scrollTop + 8)
        current = el.dataset.section;
      else break;
    }
    setActive(current);
  }

  const sourceName = (entry: Entry) => {
    if (entry.t === "unicode") return t`Standard`;
    const parent = entry.emoji.parent;
    return parent.type === "Server"
      ? (client().servers.get(parent.id)?.name ?? t`Unknown Server`)
      : t`Unknown Server`;
  };

  const Cell = (cellProps: { entry: Entry }) => (
    <button
      type="button"
      class={cell}
      aria-label={
        cellProps.entry.t === "custom"
          ? cellProps.entry.emoji.name
          : cellProps.entry.name
      }
      onClick={(e) => pick(cellProps.entry, e)}
      onMouseEnter={() => setHovered(cellProps.entry)}
      onFocus={() => setHovered(cellProps.entry)}
      use:floating={{
        contextMenu: () => <EmojiContextMenu id={entryId(cellProps.entry)} />,
      }}
    >
      <EmojiImage entry={cellProps.entry} />
    </button>
  );

  return (
    <div class={panel}>
      <nav class={rail} aria-label={t`Sections`}>
        <For each={sections()}>
          {(section, index) => (
            <>
              <Show
                when={
                  // a hairline between the personal sections and the groups
                  section.id === GROUPED[0]?.id && index() > 0
                }
              >
                <span class={railDivider} aria-hidden="true" />
              </Show>
              <button
                type="button"
                class={railButton({
                  active:
                    !filter() && (active() ?? sections()[0]?.id) === section.id,
                })}
                aria-label={section.title}
                onClick={() => jumpTo(section.id)}
                use:floating={{
                  tooltip: { placement: "right", content: section.title },
                }}
              >
                <Show
                  when={section.server}
                  fallback={
                    <Symbol size={18} fill={section.fill}>
                      {section.symbol!}
                    </Symbol>
                  }
                >
                  {(server) => <ServerIcon server={server()} />}
                </Show>
              </button>
            </>
          )}
        </For>
      </nav>

      <div class={header}>
        <label class={searchBox}>
          <Symbol size={15}>search</Symbol>
          <input
            ref={search}
            class={searchInput}
            placeholder={t`Find emoji`}
            aria-label={t`Find emoji`}
            value={filter()}
            onInput={(e) => {
              setFilter(e.currentTarget.value);
              setHovered();
              list.scrollTop = 0;
            }}
          />
        </label>
      </div>

      <div
        ref={list}
        class={body}
        onScroll={onScroll}
        onMouseLeave={() => setHovered()}
      >
        <Switch>
          <Match when={filter()}>
            <Show
              when={results().length}
              fallback={<div class={empty}>{t`Nothing found`}</div>}
            >
              <div class={grid} style={{ "padding-top": "2px" }}>
                <For each={results()}>{(entry) => <Cell entry={entry} />}</For>
              </div>
            </Show>
          </Match>
          <Match when={!filter()}>
            <For each={sections()}>
              {(section, index) => (
                <section data-section={section.id}>
                  <h3 class={sectionTitle({ first: index() === 0 })}>
                    {section.title}
                  </h3>
                  <div
                    class={grid}
                    style={{
                      // skip layout and paint of groups far off screen
                      "content-visibility": "auto",
                      "contain-intrinsic-size": `auto ${
                        Math.ceil(section.entries.length / 8) * CELL
                      }px`,
                    }}
                  >
                    <For each={section.entries}>
                      {(entry) => <Cell entry={entry} />}
                    </For>
                  </div>
                </section>
              )}
            </For>
          </Match>
        </Switch>
      </div>

      <div class={footer}>
        <Show when={preview()}>
          {(entry) => (
            <>
              <span class={previewEmoji}>
                <EmojiImage entry={entry()} />
              </span>
              <span class={previewText}>
                <span class={previewName}>
                  :
                  {entry().t === "custom"
                    ? (entry() as Entry & { t: "custom" }).emoji.name
                    : (entry() as Entry & { t: "unicode" }).name}
                  :
                </span>
                <span class={previewSource}>{sourceName(entry())}</span>
              </span>
              <button
                type="button"
                class={railButton({ starred: favSet().has(entryId(entry())) })}
                aria-pressed={favSet().has(entryId(entry()))}
                aria-label={
                  favSet().has(entryId(entry()))
                    ? t`Remove from favourites`
                    : t`Add to favourites`
                }
                onClick={() => favourites.toggleEmoji(entryId(entry()))}
                use:floating={{
                  tooltip: {
                    placement: "top",
                    content: favSet().has(entryId(entry()))
                      ? t`Remove from favourites`
                      : t`Add to favourites`,
                  },
                }}
              >
                <Symbol size={18} fill={favSet().has(entryId(entry()))}>
                  star
                </Symbol>
              </button>
            </>
          )}
        </Show>
      </div>
    </div>
  );
}

function EmojiImage(props: { entry: Entry }) {
  const { settings } = useState();
  return (
    <Switch>
      <Match when={props.entry.t === "custom"}>
        <img
          src={(props.entry as Entry & { t: "custom" }).emoji.url}
          alt=""
          loading="lazy"
          draggable={false}
        />
      </Match>
      <Match when={props.entry.t === "unicode"}>
        <UnicodeEmoji
          emoji={(props.entry as Entry & { t: "unicode" }).text}
          pack={settings.getValue("appearance:unicode_emoji")}
        />
      </Match>
    </Switch>
  );
}

function ServerIcon(props: { server: Server }) {
  return (
    <Show
      when={props.server.animatedIconURL}
      fallback={
        <span class={serverIcon}>
          {props.server.name
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0])
            .join("")
            .toUpperCase()}
        </span>
      }
    >
      <img class={serverIcon} src={props.server.animatedIconURL} alt="" />
    </Show>
  );
}

const panel = css({
  width: "100%",
  height: "100%",
  display: "grid",
  gridTemplateColumns: "48px minmax(0, 1fr)",
  gridTemplateRows: "52px minmax(0, 1fr) 52px",
  overflow: "hidden",
});

const rail = css({
  gridRow: "1 / 4",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "4px",
  padding: "8px 0",
  overflowY: "auto",
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
  background: "var(--md-sys-color-surface-container-low)",
  borderRight: "1px solid var(--md-sys-color-surface-container-highest)",
});

const railButton = cva({
  base: {
    width: "32px",
    height: "32px",
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    padding: 0,
    borderRadius: "8px",
    border: 0,
    cursor: "pointer",
    background: "transparent",
    color: "var(--md-sys-color-outline)",
    "&:hover": {
      background: "var(--md-sys-color-surface-container-highest)",
      color: "var(--md-sys-color-on-surface)",
    },
  },
  variants: {
    active: {
      true: {
        background: "var(--md-sys-color-surface-container-highest)",
        color: "var(--md-sys-color-on-surface)",
      },
    },
    starred: {
      true: {
        color: "var(--md-sys-color-primary)",
        "&:hover": { color: "var(--md-sys-color-primary)" },
      },
    },
  },
});

const railDivider = css({
  width: "20px",
  height: "1px",
  flexShrink: 0,
  background: "var(--md-sys-color-outline-variant)",
});

const serverIcon = css({
  width: "26px",
  height: "26px",
  borderRadius: "8px",
  objectFit: "cover",
  display: "grid",
  placeItems: "center",
  fontSize: "10px",
  fontWeight: 700,
  background: "var(--md-sys-color-primary)",
  color: "var(--md-sys-color-on-primary)",
});

const header = css({
  display: "flex",
  alignItems: "center",
  padding: "0 12px 0 10px",
});

const searchBox = css({
  flexGrow: 1,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  height: "32px",
  padding: "0 10px",
  borderRadius: "8px",
  background: "var(--md-sys-color-surface-container-lowest)",
  border: "1px solid var(--md-sys-color-outline-variant)",
  color: "var(--md-sys-color-outline)",
  "&:focus-within": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
});

const searchInput = css({
  flexGrow: 1,
  minWidth: 0,
  background: "transparent",
  border: 0,
  outline: 0,
  color: "var(--md-sys-color-on-surface)",
  fontSize: "13px",
  fontFamily: "inherit",
});

const body = css({
  minHeight: 0,
  overflowY: "auto",
  padding: "0 8px 8px 10px",
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
});

const sectionTitle = cva({
  base: {
    margin: 0,
    padding: "12px 4px 6px",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--md-sys-color-outline)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  variants: {
    first: { true: { paddingTop: "2px" } },
  },
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(8, 36px)",
  gap: "2px",
});

const cell = css({
  width: "36px",
  height: "36px",
  display: "grid",
  placeItems: "center",
  padding: 0,
  borderRadius: "8px",
  border: 0,
  cursor: "pointer",
  background: "transparent",
  "--emoji-size": "24px",
  "& img": { width: "24px", height: "24px", objectFit: "contain" },
  "&:hover, &:focus-visible": {
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const empty = css({
  padding: "24px 4px",
  textAlign: "center",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const footer = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "0 10px 0 12px",
  borderTop: "1px solid var(--md-sys-color-surface-container-highest)",
});

const previewEmoji = css({
  width: "26px",
  height: "26px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  "--emoji-size": "26px",
  "& img": { width: "26px", height: "26px", objectFit: "contain" },
});

const previewText = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "1px",
  "& > span": {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

const previewName = css({
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
});

const previewSource = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});
