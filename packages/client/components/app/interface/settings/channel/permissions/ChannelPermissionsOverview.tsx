import { For, Show, createEffect, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { cx } from "styled-system/css";

import {
  RoleRow,
  editorColumn,
  listColumn,
  listEditorLayout,
  wideSettingsPage,
} from "../../server/controls";

import { ChannelPermissionsEditor } from "./ChannelPermissionsEditor";

/**
 * Count set bits
 * @param v Number
 * @returns Set bits
 */
function countBits(v: bigint) {
  let bits = 0;
  for (let i = 0n; i < 52n; i++) {
    if (((1n << i) & v) === 1n << i) {
      bits++;
    }
  }

  return bits;
}

/**
 * zz: channel permissions laid out like the Roles page: roles on the left,
 * the overrides of the selected one on the right
 */
export function ChannelPermissionsOverview(props: {
  context: Channel;
  /** role to open first ("default" for everyone) */
  initial?: string;
}) {
  const { t } = useLingui();

  const [selected, setSelected] = createSignal(props.initial ?? "default");

  // fall back when the selected role goes away
  createEffect(() => {
    const id = selected();
    if (id !== "default" && !props.context.server?.roles.has(id)) {
      setSelected("default");
    }
  });

  /**
   * "+granted −denied" for roles that override anything here
   */
  function summary(roleId: string) {
    const granted = countBits(
      BigInt(props.context.rolePermissions?.[roleId]?.a || 0),
    );
    const denied = countBits(
      BigInt(props.context.rolePermissions?.[roleId]?.d || 0),
    );

    if (!granted && !denied) return undefined;

    return (
      <span
        title={t`Grants ${granted} permissions and denies ${denied} permissions`}
      >
        +{granted} −{denied}
      </span>
    );
  }

  return (
    <div class={cx(wideSettingsPage, listEditorLayout)}>
      <div class={listColumn}>
        <For each={props.context.server?.orderedRoles}>
          {(role) => (
            <RoleRow
              colour={role.colour}
              name={role.name}
              trailing={summary(role.id)}
              selected={selected() === role.id}
              onClick={() => setSelected(role.id)}
            />
          )}
        </For>
        <RoleRow
          colour="#7e838d"
          name={<Trans>All members</Trans>}
          selected={selected() === "default"}
          onClick={() => setSelected("default")}
        />
      </div>

      <div class={editorColumn}>
        <Show when={selected()} keyed>
          {(id) => (
            <Show
              when={id !== "default"}
              fallback={
                <ChannelPermissionsEditor
                  type="channel_default"
                  context={props.context}
                  spanBar
                />
              }
            >
              <ChannelPermissionsEditor
                type="channel_role"
                context={props.context}
                roleId={id}
                spanBar
              />
            </Show>
          )}
        </Show>
      </div>
    </div>
  );
}
