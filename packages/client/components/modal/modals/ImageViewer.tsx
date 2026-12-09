import { useLingui } from "@lingui/solid/macro";
import Panzoom, { type PanzoomObject } from "@panzoom/panzoom";
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
} from "solid-js";
import { Portal } from "solid-js/web";

import { MessageContextMenu } from "@revolt/app";
import { useModals } from "@revolt/modal";
import { useNavigate } from "@revolt/routing";
import { type DialogProps, Dialog } from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";
import { Time } from "@revolt/ui/components/utils/Time";

import type { Modals } from "../types";
import styles from "./ImageViewer.module.css";

export function ImageViewerModal(
  props: DialogProps & Modals & { type: "image_viewer" },
) {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { showError } = useModals();
  const gallery = createMemo(() => {
    const clicked = props.file;
    if (!clicked) return [];
    const images = props.message?.attachments?.filter(
      (f) => f.metadata.type === "Image",
    );
    return images?.some((f) => f.id === clicked.id) ? images : [clicked];
  });
  const [selectedId, select] = createSignal(props.file?.id);
  const index = () =>
    Math.max(
      0,
      gallery().findIndex((f) => f.id === selectedId()),
    );
  const file = () => gallery()[index()];
  const multiple = () => gallery().length > 1;
  const embed = () => props.embed ?? props.gif?.video ?? props.gif?.image;
  const src = () =>
    file()?.originalUrl ?? props.embed?.proxiedURL ?? embed()?.url;
  const dimensions = () => {
    const meta = file()?.metadata;
    return meta && "width" in meta ? meta : embed();
  };
  const [revealed, setRevealed] = createSignal(new Set([props.file?.id]));
  const hidden = () => file()?.isSpoiler && !revealed().has(file()?.id);
  const scale = () => zoom?.getScale() ?? 1;
  let zoom: PanzoomObject | undefined;
  let strip: HTMLDivElement | undefined;
  let swipeStart: Touch | undefined;

  function move(delta: number) {
    const next = gallery()[index() + delta];
    if (!next) return;
    const focused = document.activeElement;
    select(next.id);
    if (focused instanceof HTMLButtonElement && focused.disabled)
      (strip?.children[index()] as HTMLButtonElement | undefined)?.focus({
        preventScroll: true,
      });
  }

  function startSwipe(event: TouchEvent) {
    swipeStart =
      multiple() && scale() === 1 && event.touches.length === 1
        ? event.touches[0]
        : undefined;
  }

  function endSwipe(event: TouchEvent) {
    const start = swipeStart;
    swipeStart = undefined;
    const end = event.changedTouches[0];
    if (!start || !end || end.identifier !== start.identifier || scale() !== 1)
      return;
    const dx = end.clientX - start.clientX;
    if (
      Math.abs(dx) >= 48 &&
      Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5
    )
      move(dx < 0 ? 1 : -1);
  }

  function bindMedia(el: HTMLImageElement | HTMLVideoElement) {
    // The ref runs before insertion. Effects run once the media has its viewport.
    createEffect(() => {
      const viewport = el.parentElement!;
      const instance = Panzoom(el, {
        minScale: 1,
        maxScale: 5,
        panOnlyWhenZoomed: true,
        contain: "outside",
      });
      zoom = instance;
      const wheel = (event: WheelEvent) => instance.zoomWithWheel(event);
      viewport.addEventListener("wheel", wheel, { passive: false });
      onCleanup(() => {
        viewport.removeEventListener("wheel", wheel);
        instance.destroy();
        if (zoom === instance) zoom = undefined;
      });
    });
  }

  createEffect(() => {
    const current = index();
    strip?.children[current]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  });

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
    if (event.key === "Tab") {
      const buttons = (
        event.currentTarget as HTMLElement
      ).querySelectorAll<HTMLElement>("button:not(:disabled), a[href]");
      const first = buttons[0],
        last = buttons[buttons.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === event.currentTarget)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  const [downloading, setDownloading] = createSignal(false);
  async function download() {
    const current = file();
    if (!current || downloading()) return;
    setDownloading(true);
    try {
      const response = await fetch(current.originalUrl);
      if (!response.ok) throw new Error(t`Download failed`);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = current.filename || current.id;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      showError(error);
    } finally {
      setDownloading(false);
    }
  }

  const contextMenu = () => (
    <MessageContextMenu file={file() ?? embed()} gif={props.gif} />
  );
  const previousFocus = document.activeElement;
  onCleanup(() => {
    if (
      document.activeElement === document.body &&
      previousFocus instanceof HTMLElement &&
      previousFocus.isConnected
    )
      previousFocus.focus({ preventScroll: true });
  });

  return (
    <Portal mount={document.getElementById("floating")!}>
      <Dialog.Scrim
        dark
        style={{ "--background": "transparent" }}
        padding={false}
        overflow={false}
        show={props.show}
      >
        <Show when={props.show}>
          <section
            class={styles.viewer}
            role="dialog"
            tabIndex={-1}
            ref={(el) =>
              queueMicrotask(
                () => el.isConnected && el.focus({ preventScroll: true }),
              )
            }
            aria-modal="true"
            aria-label={t`Attachment viewer`}
            onKeyDown={onKeyDown}
            onClick={(e) => {
              if (
                e.target === e.currentTarget ||
                (e.target as HTMLElement).hasAttribute("data-backdrop")
              )
                props.onClose();
            }}
          >
            <header class={styles.header} data-backdrop>
              <Show when={props.message}>
                {(message) => (
                  <div class={styles.author}>
                    <span class={styles.avatar}>
                      <Show
                        when={message().avatarURL}
                        fallback={message().username?.[0]}
                      >
                        {(url) => <img src={url()} alt="" />}
                      </Show>
                    </span>
                    <div>
                      <strong>{message().username}</strong>
                      <small>
                        <Time
                          value={message().createdAt}
                          format="messageHeader"
                        />
                        <Show when={message().channel?.displayName}>
                          {(name) => (
                            <>
                              {" "}
                              · {message().channel?.serverId ? "# " : ""}
                              {name()}
                            </>
                          )}
                        </Show>
                      </small>
                    </div>
                  </div>
                )}
              </Show>
              <div class={styles.actions}>
                <Show when={props.message?.channel}>
                  <button
                    class={styles.headerAction}
                    title={t`Go to message`}
                    aria-label={t`Go to message`}
                    onClick={() => {
                      props.onClose();
                      navigate(props.message!.path);
                    }}
                  >
                    <Symbol size={20}>chat_bubble_outline</Symbol>
                    <span>{t`Go to message`}</span>
                  </button>
                </Show>
                <Show when={file()}>
                  <button
                    class={styles.headerAction}
                    disabled={downloading()}
                    onClick={download}
                    title={t`Download`}
                    aria-label={t`Download`}
                  >
                    <Symbol size={20}>download</Symbol>
                    <span>{t`Download`}</span>
                  </button>
                </Show>
                <button
                  class={styles.close}
                  onClick={props.onClose}
                  title={t`Close`}
                  aria-label={t`Close`}
                >
                  <Symbol size={21}>close</Symbol>
                </button>
              </div>
            </header>
            <div class={styles.stage} data-backdrop>
              <Show when={multiple()}>
                <button
                  class={styles.prev}
                  disabled={index() === 0}
                  title={t`Previous attachment`}
                  aria-label={t`Previous attachment`}
                  onClick={() => move(-1)}
                >
                  <Symbol>chevron_left</Symbol>
                </button>
              </Show>
              <div class={styles.space} data-backdrop>
                <div
                  class={styles.frame}
                  style={{
                    "--ratio":
                      (dimensions()?.width || 1) / (dimensions()?.height || 1),
                    "--natural": (dimensions()?.width || 1088) + "px",
                  }}
                  data-backdrop
                >
                  <div
                    class={styles.window}
                    onTouchStart={startSwipe}
                    onTouchEnd={endSwipe}
                    onTouchCancel={() => {
                      swipeStart = undefined;
                    }}
                  >
                    <Show
                      when={!hidden()}
                      fallback={
                        <button
                          class={styles.reveal}
                          onClick={() =>
                            setRevealed(new Set([...revealed(), file()?.id]))
                          }
                        >{t`Click to show spoiler`}</button>
                      }
                    >
                      <Show when={src()} keyed>
                        {(url) => (
                          <Show
                            when={props.gif?.video}
                            fallback={
                              <img
                                ref={bindMedia}
                                src={url}
                                alt={file()?.filename ?? t`Attachment`}
                                draggable={false}
                                use:floating={{ contextMenu }}
                              />
                            }
                          >
                            <video
                              ref={bindMedia}
                              src={url}
                              playsinline
                              loop
                              muted
                              autoplay
                              use:floating={{ contextMenu }}
                            />
                          </Show>
                        )}
                      </Show>
                    </Show>
                  </div>
                  <div class={styles.caption}>
                    <strong>
                      {file()?.filename ?? props.gif?.title ?? t`Attachment`}
                    </strong>
                    <small>
                      {dimensions() &&
                        `${dimensions()!.width} × ${dimensions()!.height}`}
                      {file()?.size ? " · " + file()!.humanReadableSize : ""}
                    </small>
                  </div>
                </div>
              </div>
              <Show when={multiple()}>
                <button
                  class={styles.next}
                  disabled={index() === gallery().length - 1}
                  title={t`Next attachment`}
                  aria-label={t`Next attachment`}
                  onClick={() => move(1)}
                >
                  <Symbol>chevron_right</Symbol>
                </button>
              </Show>
            </div>
            <Show when={multiple()}>
              <footer class={styles.footer} data-backdrop>
                <div class={styles.strip} ref={strip}>
                  <For each={gallery()}>
                    {(item, i) => (
                      <button
                        title={item.filename}
                        aria-label={item.filename ?? t`Attachment`}
                        aria-current={i() === index() ? "true" : undefined}
                        onClick={() => select(item.id)}
                      >
                        <Show
                          when={!item.isSpoiler || revealed().has(item.id)}
                          fallback={<Symbol size={20}>visibility_off</Symbol>}
                        >
                          <img
                            src={item.createFileURL() ?? item.previewUrl}
                            alt=""
                            draggable={false}
                          />
                        </Show>
                      </button>
                    )}
                  </For>
                </div>
                <small aria-live="polite">{t`Attachment ${index() + 1} of ${gallery().length}`}</small>
              </footer>
            </Show>
          </section>
        </Show>
      </Dialog.Scrim>
    </Portal>
  );
}
