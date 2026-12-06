import { JSX, Match, Show, Switch, createEffect, on } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useParams } from "@revolt/routing";

import { MobileCallBar } from "./MobileCallBar";
import { MobileHome } from "./MobileHome";
import { MobileMentions } from "./MobileMentions";
import { MobileTabBar } from "./MobileTabBar";
import { MobileYou } from "./MobileYou";
import { mobileTab, setMobileLastServer, setMobileTab } from "./state";
import { emptyLine } from "./styles";

/**
 * zz: the list side of the phone layout (under the sliding content pane):
 * the open tab, the call strip and the tab bar
 */
export function MobileShell(props: {
  /** server rail */
  serverList: JSX.Element;
  /** channel list of the open server */
  serverSidebar: JSX.Element;
}) {
  const params = useParams<{ server?: string }>();

  // follow navigation made elsewhere (links, notifications, the rail)
  createEffect(
    on(
      () => params.server,
      (server) => {
        if (server) {
          setMobileLastServer(server);
          if (mobileTab() === "home") setMobileTab("servers");
        } else if (mobileTab() === "servers") {
          setMobileTab("home");
        }
      },
    ),
  );

  return (
    <div class={shell}>
      <Switch>
        <Match when={mobileTab() === "servers"}>
          <div class={servers}>
            {props.serverList}
            <Show
              when={params.server}
              fallback={
                <div class={noServer}>
                  <span class={emptyLine}>
                    <Trans>You haven't joined any servers yet.</Trans>
                  </span>
                </div>
              }
            >
              {props.serverSidebar}
            </Show>
          </div>
        </Match>
        <Match when={mobileTab() === "home"}>
          <MobileHome />
        </Match>
        <Match when={mobileTab() === "mentions"}>
          <MobileMentions />
        </Match>
        <Match when={mobileTab() === "you"}>
          <MobileYou />
        </Match>
      </Switch>
      <MobileCallBar />
      <MobileTabBar />
    </div>
  );
}

const shell = css({
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  // MobileChannels mockup: #0b0c0e behind the rail
  background:
    "color-mix(in srgb, var(--md-sys-color-surface-container-lowest) 78%, black)",
});

const servers = css({
  flexGrow: 1,
  minHeight: 0,
  display: "flex",
});

const noServer = css({
  flexGrow: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderTopLeftRadius: "16px",
  background: "var(--md-sys-color-surface-container-low)",
});
