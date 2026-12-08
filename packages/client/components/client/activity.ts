import { Accessor, createEffect, createSignal, on, onCleanup } from "solid-js";

import type { Client } from "@stoat/lib";

import type { UserActivity } from "@revolt/ui/components/features/profiles/Activity";

/**
 * zz: what Stoyak says we are playing (null: nothing, or not Stoyak)
 */
const [nativeActivity, setNativeActivity] = createSignal<UserActivity | null>(
  null,
);
export { nativeActivity };

// the server takes changes this often at most
const MIN_INTERVAL = 15_000;
// and gets the activity again now and then: it is cleared when the last
// session disconnects, which can race with a reconnect
const REFRESH = 5 * 60_000;

async function put(client: Client, activity: UserActivity | null) {
  const api = client.api as unknown as {
    baseURL: string;
    config: { headers?: Record<string, string> };
  };
  const response = await fetch(`${api.baseURL}/users/@me/zz_activity`, {
    method: "PUT",
    headers: { ...api.config.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ activity }),
  });
  if (!response.ok) throw new Error(`zz_activity: ${response.status}`);
}

/**
 * Send Stoyak's activity to our server while logged in
 */
export function useActivityReporter(client: Accessor<Client | undefined>) {
  const native = window.native?.activity;
  if (!native) return;

  native.onChange((activity) => setNativeActivity(activity));
  void native.get().then((activity) => setNativeActivity(activity));

  let sent: string | undefined;
  let sentAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    const clnt = client();
    if (!clnt?.ready()) return;

    const activity = nativeActivity();
    const body = JSON.stringify(activity);
    if (body === sent) return;

    sent = body;
    sentAt = Date.now();
    put(clnt, activity).catch((e) => {
      sent = undefined;
      console.warn("[activity]", e);
    });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(0, sentAt + MIN_INTERVAL - Date.now()));
  }

  createEffect(on(nativeActivity, schedule));

  // (re)connected: the server may have dropped it meanwhile
  createEffect(
    on(
      () => client()?.ready(),
      (ready) => {
        if (!ready) return;
        sent = undefined;
        schedule();
      },
    ),
  );

  const refresh = setInterval(() => {
    if (!nativeActivity()) return;
    sent = undefined;
    schedule();
  }, REFRESH);

  onCleanup(() => {
    clearTimeout(timer);
    clearInterval(refresh);
  });
}
