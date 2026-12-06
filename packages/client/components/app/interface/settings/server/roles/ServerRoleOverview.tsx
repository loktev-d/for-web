import {
  Show,
  createEffect,
  createMemo,
  createSignal,
  onMount,
} from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { Server } from "@stoat/lib";
import { useMutation } from "@tanstack/solid-query";
import { css, cx } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { Avatar, Draggable } from "@revolt/ui";
import { createDragHandle } from "@revolt/ui/components/utils/Draggable";

import { ChannelPermissionsEditor } from "../../channel/permissions/ChannelPermissionsEditor";
import {
  NewRoleButton,
  RoleRow,
  editorColumn,
  listColumn,
  listEditorLayout,
  wideSettingsPage,
} from "../controls";

import { ServerRoleEditor } from "./ServerRoleEditor";

/** same threshold as the member sidebar: don't fetch everyone above this */
const LARGE_SERVER_MEMBER_THRESHOLD = 1000;

/**
 * zz: Roles page from the ServerSettings mockup: role list on the left,
 * the selected role's editor on the right
 */
export function ServerRoleOverview(props: {
  context: Server;
  /** role to open first ("default" for everyone) */
  initial?: string;
}) {
  const client = useClient();
  const { openModal, showError } = useModals();

  const firstRole = () => props.context.orderedRoles[0]?.id ?? "default";

  const [selected, setSelected] = createSignal(props.initial ?? firstRole());

  /** a role we just created, which arrives over the socket a bit later */
  let created: string | undefined;

  // fall back when the selected role goes away
  createEffect(() => {
    const id = selected();
    if (id === created && props.context.roles.has(id)) created = undefined;
    if (id !== "default" && id !== created && !props.context.roles.has(id)) {
      setSelected(firstRole());
    }
  });

  const change = useMutation(() => ({
    mutationFn: (order: string[]) => props.context.setRoleOrdering(order),
    onError: showError,
  }));

  function createRole() {
    openModal({
      type: "create_role",
      server: props.context,
      callback(roleId) {
        created = roleId;
        setSelected(roleId);
      },
    });
  }

  const large = () =>
    props.context.approximateMemberCount > LARGE_SERVER_MEMBER_THRESHOLD;

  onMount(() => {
    if (!large()) props.context.syncMembers().catch(() => {});
  });

  /**
   * Members per role, only when all members are loaded
   */
  const counts = createMemo(() => {
    if (large()) return;

    const perRole = new Map<string, number>();
    const members = client().serverMembers.filter(
      (member) => member.id.server === props.context.id,
    );

    for (const member of members) {
      for (const role of member.roles ?? []) {
        perRole.set(role, (perRole.get(role) ?? 0) + 1);
      }
    }

    return { perRole, total: members.length };
  });

  return (
    <div class={cx(wideSettingsPage, listEditorLayout)}>
      <div class={listColumn}>
        <NewRoleButton onClick={createRole}>
          <Trans>New role</Trans>
        </NewRoleButton>

        <Draggable
          dragHandles
          items={props.context.orderedRoles}
          onChange={change.mutate}
        >
          {(entry) => (
            <RoleRow
              colour={entry.item.colour}
              name={
                <>
                  {entry.item.name}
                  <Show when={entry.item.icon}>
                    <span class={roleIcon}>
                      <Avatar
                        shape="rounded-square"
                        src={entry.item.icon!.previewUrl}
                        size={16}
                      />
                    </span>
                  </Show>
                </>
              }
              trailing={
                counts()
                  ? (counts()!.perRole.get(entry.item.id) ?? 0)
                  : undefined
              }
              selected={selected() === entry.item.id}
              onClick={() => setSelected(entry.item.id)}
              dragHandle={createDragHandle(
                entry.dragDisabled,
                entry.setDragDisabled,
              )}
            />
          )}
        </Draggable>

        <RoleRow
          colour="#7e838d"
          name={<Trans>All members</Trans>}
          trailing={counts()?.total}
          selected={selected() === "default"}
          onClick={() => setSelected("default")}
        />

        <Show when={change.isPending}>
          <span class={savingNote}>
            <Trans>(changes are being saved…)</Trans>
          </span>
        </Show>
      </div>

      <div class={editorColumn}>
        <Show when={selected()} keyed>
          {(id) => (
            <Show
              when={id !== "default"}
              fallback={
                <ChannelPermissionsEditor
                  type="server_default"
                  context={props.context}
                  spanBar
                />
              }
            >
              {/* wait for a freshly created role to arrive */}
              <Show when={props.context.roles.has(id)}>
                <ServerRoleEditor
                  context={props.context}
                  roleId={id}
                  onDeleted={() => setSelected(firstRole())}
                />
              </Show>
            </Show>
          )}
        </Show>
      </div>
    </div>
  );
}

const roleIcon = css({
  display: "inline-flex",
  verticalAlign: "middle",
  marginInlineStart: "6px",
});

const savingNote = css({
  padding: "4px 12px",
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});
