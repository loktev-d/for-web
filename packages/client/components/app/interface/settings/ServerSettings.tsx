import { Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Server } from "@stoat/lib";
import { css } from "styled-system/css";

import { useUser } from "@revolt/client";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";

import { SettingsConfiguration } from ".";
import { SidebarButton } from "./_layout/SidebarButton";
import { ChannelPermissionsEditor } from "./channel/permissions/ChannelPermissionsEditor";
import Overview from "./server/Overview";
import { ListServerBans } from "./server/bans/ListBans";
import { EmojiList } from "./server/emojis/EmojiList";
import { ListServerInvites } from "./server/invites/ListServerInvites";
import { ServerRoleEditor } from "./server/roles/ServerRoleEditor";
import { ServerRoleOverview } from "./server/roles/ServerRoleOverview";
import { Discoverable } from "./shared/Discoverable";
import { BackCard } from "./user/_AccountCard";

const Config: SettingsConfiguration<Server> = {
  /**
   * Page titles
   * @param key
   */
  title(ctx, key) {
    const { t } = useLingui();

    if (key.startsWith("roles/")) {
      if (key === "roles/default") return t`Everyone`;

      return ctx.context.roles.get(key.substring(6))?.name ?? "";
    }

    return ctx.entries
      .flatMap((category) => category.entries)
      .find((entry) => entry.id === key)?.title as string;
  },

  /**
   * Render the current server settings page
   */
  // we take care of the reactivity ourselves
  /* eslint-disable solid/components-return-once */
  render(props, server) {
    const id = props.page();

    if (!server.$exists) {
      useModals().pop();
      return null;
    }

    if (id?.startsWith("roles/")) {
      if (id === "roles/default") {
        return (
          <ChannelPermissionsEditor type="server_default" context={server} />
        );
      }

      return <ServerRoleEditor context={server} roleId={id.substring(6)} />;
    }

    switch (id) {
      case "overview":
        return <Overview server={server} />;
      case "discover":
        return <Discoverable discoverable={server} fullPage={true} />;
      case "emojis":
        return <EmojiList server={server} />;
      case "roles":
        return <ServerRoleOverview context={server} />;
      case "invites":
        return <ListServerInvites server={server} />;
      case "bans":
        return <ListServerBans server={server} />;

      default:
        return null;
    }
  },
  /* eslint-enable solid/components-return-once */

  /**
   * Generate list of categories / entries for server settings
   * @returns List
   */
  list(server, onClose) {
    const user = useUser();
    const { openModal, pop } = useModals();

    return {
      context: server,
      prepend: <BackCard onClose={onClose} />,
      narrow: true,
      // zz: the danger action sits at the bottom of the sidebar
      footer: (
        <Show when={server.ownerId === user()?.id}>
          <SidebarButton
            class={dangerRow}
            noDrawer
            onClick={() => {
              openModal({
                type: "delete_server",
                server,
                onDelete: () => pop(),
              });
            }}
          >
            <Trans>Delete Server</Trans>
          </SidebarButton>
        </Show>
      ),
      entries: [
        {
          title: <TextWithEmoji content={server.name} />,
          entries: [
            {
              id: "overview",
              icon: null,
              title: <Trans>Overview</Trans>,
            },
            {
              id: "discover",
              hidden: !(server.ownerId === user()?.id),
              icon: null,
              title: <Trans>Discover</Trans>,
            },
            {
              hidden: !server.havePermission("ManageCustomisation"),
              id: "emojis",
              icon: null,
              title: <Trans>Emojis</Trans>,
            },
            {
              hidden: true,
              id: "members",
              icon: null,
              title: <Trans>Members</Trans>,
            },
            {
              hidden: !(
                server.havePermission("ManageRole") ||
                server.havePermission("ManagePermissions")
              ),
              id: "roles",
              icon: null,
              title: <Trans>Roles</Trans>,
            },
            {
              hidden: !server.havePermission("ManageServer"),
              id: "invites",
              icon: null,
              title: <Trans>Invites</Trans>,
            },
            {
              hidden: !server.havePermission("BanMembers"),
              id: "bans",
              icon: null,
              title: <Trans>Bans</Trans>,
            },
          ],
        },
      ],
    };
  },
};

export default Config;

export type ServerSettingsProps = {
  /**
   * Server
   */
  server: Server;
};

const dangerRow = css({
  color: "var(--md-sys-color-error) !important",
});
