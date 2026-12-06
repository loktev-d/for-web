import { Accessor, For, Setter, Show, onMount } from "solid-js";

import { styled } from "styled-system/jsx";

import { css } from "styled-system/css";

import { OverflowingText } from "@revolt/ui";

import { SettingsList } from "..";
import { useSettingsNavigation } from "../Settings";

import {
  SidebarButton,
  SidebarButtonContent,
  SidebarButtonTitle,
} from "./SidebarButton";

/**
 * Settings Sidebar Layout
 */
export function SettingsSidebar(props: {
  list: Accessor<SettingsList<unknown>>;
  setPage: Setter<string | undefined>;
  page: Accessor<string | undefined>;
}) {
  const { navigate } = useSettingsNavigation();

  /**
   * Select first page on load
   */
  onMount(() => {
    if (!props.page()) {
      props.setPage(props.list().entries[0].entries[0].id);
    }
  });

  return (
    <Base class="settings_sidebar" narrow={!!props.list().narrow}>
      <div use:invisibleScrollable>
        <Content class="content">
          {props.list().prepend}
          <For each={props.list().entries}>
            {(category) => (
              <Show when={!category.hidden}>
                <>
                  <Show when={category.title}>
                    <CategoryTitle>{category.title}</CategoryTitle>
                  </Show>
                  <>
                    <For each={category.entries}>
                      {(entry) => (
                        <Show when={!entry.hidden}>
                          <SidebarButton
                            onClick={() => navigate(entry)}
                            aria-selected={
                              props.page()?.split("/")[0] ===
                              entry.id?.split("/")[0]
                            }
                          >
                            <SidebarButtonTitle>
                              {/* zz: text only, as in the mockups */}
                              <SidebarButtonContent>
                                <OverflowingText>{entry.title}</OverflowingText>
                              </SidebarButtonContent>
                            </SidebarButtonTitle>
                            {/*<SidebarButtonIcon>
                                <Symbol size={20}>open_in_new</Symbol>
                                <Symbol size={20}>error</Symbol>
                              </SidebarButtonIcon>*/}
                          </SidebarButton>
                        </Show>
                      )}
                    </For>
                  </>
                </>
              </Show>
            )}
          </For>
          {props.list().append}
          <Show when={props.list().footer}>
            <div class={spacer} />
            {props.list().footer}
          </Show>
        </Content>
      </div>
    </Base>
  );
}

const spacer = css({ flexGrow: 1, minHeight: "16px" });

/**
 * Base layout of the sidebar
 *
 * zz: Settings mockups: a fixed 300px column on its own darker surface,
 * padding 32px 16px 20px 40px, 36px text rows
 */
const Base = styled("div", {
  base: {
    display: "flex",
    flex: "0 0 300px",
    height: "100%",
    background: "var(--md-sys-color-surface-container-low)",

    "& > div": {
      width: "100%",
      height: "100%",
    },

    _phone: {
      position: "absolute",
      top: "var(--inset-top)",
      bottom: "var(--inset-bottom)",
      height: "auto",
      width: "100vw",
      flex: "unset",
      paddingLeft: "12px",
    },
  },
  variants: {
    narrow: {
      true: {
        flexBasis: "280px",
        "& .content": { paddingInlineStart: "32px" },
      },
    },
  },
});

/**
 * Aligned content within the sidebar
 */
const Content = styled("div", {
  base: {
    minHeight: "100%",
    boxSizing: "border-box",
    padding: "32px 16px 20px 40px",
    display: "flex",
    gap: "2px",

    flexDirection: "column",

    "& a > div": {
      margin: 0,
    },

    _tablet: {
      padding: "16px 12px 16px 16px",
    },
    _phone: {
      padding: "8px 0",
    },
  },
});

/**
 * Titles for each category
 */
const CategoryTitle = styled("span", {
  base: {
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    flexShrink: 0,

    textTransform: "uppercase",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    padding: "18px 10px 6px",

    color: "var(--md-sys-color-outline)",

    "&:first-of-type": { paddingTop: 0 },
  },
});
