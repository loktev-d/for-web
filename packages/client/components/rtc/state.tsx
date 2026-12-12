import {
  Accessor,
  batch,
  createContext,
  createEffect,
  createSignal,
  JSX,
  Setter,
  useContext,
} from "solid-js";
import {
  RoomContext,
  TrackReferenceOrPlaceholder,
  useTracks,
} from "solid-livekit-components";

import { Channel } from "@stoat/lib";
import {
  LocalTrackPublication,
  Room,
  ScreenShareCaptureOptions,
  ScreenSharePresets,
  Track,
  TrackEvent,
  VideoEncoding,
  VideoPresets,
} from "livekit-client";

import { SoundController, useSound } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { ModalController, useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import {
  NoiseSuppresionState,
  ScreenShareQualityName,
  Voice as VoiceSettings,
} from "@revolt/state/stores/Voice";
import { VoiceCallCardContext } from "@revolt/ui/components/features/voice/callCard/VoiceCallCard";

import { Device, useDevice } from "@revolt/common";
import { InRoom } from "./components/InRoom";
import { RoomAudioManager } from "./components/RoomAudioManager";
import { monitorStreams } from "./streamVisibility";
import { VoiceProcessor } from "./VoiceProcessor";

/**
 * 1080p at 60fps for game streaming; LiveKit only ships 1080p up to 30fps.
 * 6 Mbps keeps fast motion readable with H.264 without flooding viewers.
 */
const SCREEN_SHARE_1080P60 = {
  resolution: { width: 1920, height: 1080, frameRate: 60 },
  encoding: { maxBitrate: 6_000_000, maxFramerate: 60 },
};

/**
 * zz: 1440p ("2K") for those whose uplink and GPU allow it; H.264 at
 * 8 Mbps (30 fps) and 12 Mbps (60 fps)
 */
const SCREEN_SHARE_1440P30 = {
  resolution: { width: 2560, height: 1440, frameRate: 30 },
  encoding: { maxBitrate: 8_000_000, maxFramerate: 30 },
};
const SCREEN_SHARE_1440P60 = {
  resolution: { width: 2560, height: 1440, frameRate: 60 },
  encoding: { maxBitrate: 12_000_000, maxFramerate: 60 },
};

type State =
  | "READY"
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "RECONNECTING";

export type VoiceLayout = "fullscreen" | "expanded" | "collapsed" | undefined;

type ScreenShareQuality = Required<
  Pick<ScreenShareCaptureOptions, "contentHint" | "resolution">
> & {
  name: ScreenShareQualityName;
  fullName: string;
  encoding: VideoEncoding;
};

/**
 * Voice call state and controls
 */
export class Voice {
  #settings: VoiceSettings;

  channel: Accessor<Channel | undefined>;
  #setChannel: Setter<Channel | undefined>;

  room: Accessor<Room | undefined>;
  #setRoom: Setter<Room | undefined>;
  #stopWatching?: () => void;

  vidTracks: Accessor<TrackReferenceOrPlaceholder[]>;

  state: Accessor<State>;
  #setState: Setter<State>;

  deafen: Accessor<boolean>;
  microphone: Accessor<boolean>;

  video: Accessor<boolean>;
  #setVideo: Setter<boolean>;

  screenshare: Accessor<boolean>;
  #setScreenshare: Setter<boolean>;

  layout: Accessor<VoiceLayout>;
  #setLayout: Setter<VoiceLayout>;

  focusId: Accessor<string | undefined>;
  #setFocus: Setter<string | undefined>;

  showBar: Accessor<boolean>;
  #setShowBar: Setter<boolean>;

  private sound: SoundController;
  private device: Device;

  private openModal;
  private config;
  private limits;
  private screenShareTracks: Set<string>;
  private voiceProcessor?: VoiceProcessor;

  constructor(
    voiceSettings: VoiceSettings,
    modals: ModalController,
    sound: SoundController,
    device: Device,
  ) {
    this.#settings = voiceSettings;
    this.sound = sound;
    this.device = device;

    const [channel, setChannel] = createSignal<Channel>();
    this.channel = channel;
    this.#setChannel = setChannel;

    const [room, setRoom] = createSignal<Room>();
    this.room = room;
    this.#setRoom = setRoom;

    this.vidTracks = () => [];

    const [state, setState] = createSignal<State>("READY");
    this.state = state;
    this.#setState = setState;

    this.deafen = () => voiceSettings.deafen;
    this.microphone = () => voiceSettings.micOn && !voiceSettings.deafen;

    const [video, setVideo] = createSignal(false);
    this.video = video;
    this.#setVideo = setVideo;

    const [screenshare, setScreenshare] = createSignal(false);
    this.screenshare = screenshare;
    this.#setScreenshare = setScreenshare;

    const [layout, setLayout] = createSignal<VoiceLayout>();
    this.layout = layout;
    this.#setLayout = setLayout;

    const [focus, setFocus] = createSignal<string>();
    this.focusId = focus;
    this.#setFocus = setFocus;

    const [showBar, setShowBar] = createSignal(true);
    this.showBar = showBar;
    this.#setShowBar = setShowBar;

    const inst = useInstance();
    this.config = inst.config;
    this.limits = inst.limits;
    this.openModal = modals.openModal;

    this.screenShareTracks = new Set();

    // Setup settings listeners
    this.settingsListeners();
  }

  // Dynamically set echo cancellation and gain control when the settings are changed
  // These functions are needed to maintain reactivity. Don't ask me why but if you make them not functions it breaks.
  private settingsListeners() {
    const getSettings = () => this.#settings;

    const setEchoCancellation = (echoCancellation: boolean) => {
      const track = this.getMicrophoneTrack()?.audioTrack;
      if (track) {
        track.constraints.echoCancellation = echoCancellation;
      }
    };

    const setAutoGainControl = (autoGainControl: boolean) => {
      const track = this.getMicrophoneTrack()?.audioTrack;
      if (track) {
        track.constraints.autoGainControl = autoGainControl;
      }
    };

    const setNoiseSuppression = (noiseSuppression: NoiseSuppresionState) => {
      const track = this.getMicrophoneTrack()?.audioTrack;
      if (track) {
        if (noiseSuppression === "browser") {
          track.constraints.noiseSuppression = true;
          //@ts-expect-error voiceIsolation is not yet standard, but it supported by livekit and most chromium based browsers, including electron.
          track.constraints.voiceIsolation = true;
        } else {
          track.constraints.noiseSuppression = false;
          //@ts-expect-error voiceIsolation is not yet standard, but it supported by livekit and most chromium based browsers, including electron.
          track.constraints.voiceIsolation = false;
        }
      }
    };

    const restartTrack = () => {
      const track = this.getMicrophoneTrack()?.audioTrack;
      if (track) {
        track.restartTrack();
      }
    };

    createEffect(() => {
      setEchoCancellation(getSettings().echoCancellation ?? true);
      setAutoGainControl(getSettings().autoGainControl ?? true);
      setNoiseSuppression(getSettings().noiseSupression ?? "browser");
      restartTrack();
    });
  }

  async connect(channel: Channel, auth?: { url: string; token: string }) {
    this.disconnect();

    this.device.setWakeLocked();

    const room = new Room({
      audioCaptureDefaults: {
        deviceId: this.#settings.preferredAudioInputDevice,
        echoCancellation: this.#settings.echoCancellation,
        noiseSuppression: this.#settings.noiseSupression === "browser",
        autoGainControl: this.#settings.autoGainControl,
        voiceIsolation: this.#settings.noiseSupression === "browser",
      },
      audioOutput: {
        deviceId: this.#settings.preferredAudioOutputDevice,
      },
      videoCaptureDefaults: {
        // TODO: Support higher resolutions based on limits
        resolution: VideoPresets.h720.resolution,
        deviceId: this.#settings.preferredVideoDevice,
      },
      publishDefaults: {
        videoEncoding: VideoPresets.h720.encoding,
        screenShareEncoding: ScreenSharePresets.h720fps30.encoding,
        // H.264 is hardware-encoded by Chromium on most Windows GPUs
        // (NVENC/AMF/QSV via Media Foundation), VP8 (the default) always
        // costs CPU, which competes with the game being played.
        videoCodec: "h264",
      },
      // Only receive the video layer that fits the tile it is shown in,
      // and stop encoding layers nobody is watching.
      adaptiveStream: true,
      dynacast: true,
    });

    this.vidTracks = useTracks(
      [
        { source: Track.Source.Camera, withPlaceholder: true },
        { source: Track.Source.ScreenShare, withPlaceholder: false },
      ],
      { room, onlySubscribed: false },
    );

    batch(() => {
      this.#setRoom(room);
      this.#setChannel(channel);
      this.#setState("CONNECTING");
      this.#setVideo(false);
      this.#setScreenshare(false);
    });

    room.addListener("connected", () => {
      this.#setState("CONNECTED");
      // zz: joining resets is_receiving on the server
      if (this.#settings.deafen) channel.setDeafened(true).catch(() => {});
      // zz: a deafened user joins with the microphone off too; it used to
      // go live here and the next undeafen then switched it off again
      if (
        this.speakingPermission &&
        this.#settings.micOn &&
        !this.#settings.deafen
      )
        room.localParticipant.setMicrophoneEnabled(true).then((track) => {
          this.#settings.micOn = track != null;
        });
      for (const p of room.remoteParticipants.values()) {
        const screenShareTrack = p.getTrackPublication(
          Track.Source.ScreenShare,
        );
        if (screenShareTrack) {
          this.screenShareTracks.add(screenShareTrack.trackSid);
        }
      }
      this.sound.playSound("userJoinVoice");
    });

    room.addListener("disconnected", () => this.#setState("DISCONNECTED"));

    room.addListener("localTrackPublished", (pub) => {
      if (pub.audioTrack && pub.audioTrack.source === Track.Source.Microphone) {
        if (!pub.audioTrack.getProcessor()) {
          pub.audioTrack?.setProcessor(
            (this.voiceProcessor = new VoiceProcessor(this.#settings)),
          );
        }
      }
    });

    room.addListener("participantConnected", () => {
      this.sound.playSound("userJoinVoice");
    });

    room.addListener("participantDisconnected", () => {
      this.sound.playSound("userLeaveVoice");
    });

    room.addListener("trackPublished", (pub) => {
      if (pub.source === Track.Source.ScreenShare) {
        pub.once("subscribed", (track) => {
          // Play the sound once playback starts, which might be quite a bit after subscription
          // as it starts paused for the screen share settings modal.
          track.once("videoPlaybackStarted", () => {
            this.sound.playSound("streamStart");
            if (track.sid) {
              this.screenShareTracks.add(track.sid);
            }
          });
        });
      }
    });

    room.addListener("trackUnpublished", (unpub) => {
      if (this.screenShareTracks.has(unpub.trackSid)) {
        this.sound.playSound("streamEnd");
        this.screenShareTracks.delete(unpub.trackSid);
      }
    });

    // Another connect() or disconnect() may run while this one is waiting,
    // e.g. when quickly switching channels. Stop as soon as this room is no
    // longer the current one, so it can't stay connected in the background.
    const isCurrent = () => this.room() === room;

    // zz: viewer count. Tell the call whose screen share is on our screen;
    // our API fork turns it into the participant attribute `zz.watching`
    // all clients see. A collapsed call keeps the subscription, so what
    // counts is adaptive stream visibility (an attached, visible element
    // in a visible window), which also drops when the window is hidden
    let watchingSent = "";
    let watchingTimer: ReturnType<typeof setTimeout> | undefined;
    const reportWatching = () => {
      clearTimeout(watchingTimer);
      watchingTimer = setTimeout(() => {
        if (!isCurrent() || room.state !== "connected") return;
        const streams = [...room.remoteParticipants.values()]
          .filter((p) => {
            const pub = p.getTrackPublication(Track.Source.ScreenShare);
            return (
              !!pub?.isSubscribed &&
              pub.isEnabled &&
              !visibility?.excluded(pub.track)
            );
          })
          .map((p) => p.identity)
          .sort();
        const key = streams.join(",");
        if (key === watchingSent) return;
        watchingSent = key;
        channel.setWatchingStreams(streams).catch(() => {
          // try again on the next change
          watchingSent = "\0";
        });
      }, 500);
    };
    const measure = globalThis.window?.native?.streamVisibility;
    const visibility = measure
      ? monitorStreams(measure, reportWatching)
      : undefined;
    this.#stopWatching = () => {
      clearTimeout(watchingTimer);
      visibility?.stop();
    };
    room.addListener("disconnected", this.#stopWatching);
    room.addListener("trackSubscribed", (track, pub) => {
      if (pub.source !== Track.Source.ScreenShare) return;
      visibility?.add(track);
      track.on(TrackEvent.VisibilityChanged, reportWatching);
      reportWatching();
    });
    room.addListener("trackUnsubscribed", (track, pub) => {
      if (pub.source !== Track.Source.ScreenShare) return;
      visibility?.remove(track);
      track.off(TrackEvent.VisibilityChanged, reportWatching);
      reportWatching();
    });

    // Gather latency
    const selected = await Promise.any(
      this.config.features.livekit.nodes.map(async (node) => {
        return fetch(node.public_url.replace("wss", "https")).then(() => {
          return node.name;
        });
      }),
    );
    if (!isCurrent()) return;

    if (!auth) {
      auth = await channel.joinCall(selected);
      if (!isCurrent()) return;
    }

    try {
      await room.connect(auth.url, auth.token, {
        autoSubscribe: false,
      });
    } finally {
      // disconnect() may have been called while connecting
      if (!isCurrent()) room.disconnect();
    }
  }

  disconnect() {
    this.device.releaseWakeLock();
    try {
      const room = this.room();
      if (!room) return;

      this.#stopWatching?.();
      this.#stopWatching = undefined;
      room.removeAllListeners();
      room.disconnect();

      batch(() => {
        this.#setState("READY");
        this.#setRoom();
        this.#setChannel();
        this.#setLayout();
        this.vidTracks = () => [];
      });

      this.screenShareTracks = new Set();

      this.sound.playSound("userLeaveVoice");
    } catch (e) {
      this.onErr(e);
    }
  }

  // zz: one mute/deafen change at a time: quick clicks (the overlay card,
  // a hotkey) used to overlap while the microphone was starting
  #micQueue: Promise<void> = Promise.resolve();
  #queueMic(change: () => Promise<void>) {
    this.#micQueue = this.#micQueue.then(change, change);
    return this.#micQueue;
  }

  toggleDeafen(fromMute?: boolean) {
    return this.#queueMic(async () => {
      try {
        const room = this.room();
        if (!room) throw "invalid state";
        const deafen = !this.#settings.deafen;
        // zz: set the microphone from the new state instead of flipping it,
        // so it can't end up the other way round from what the UI shows
        const microphone =
          !deafen &&
          (this.#settings.micOn || !!fromMute) &&
          this.speakingPermission;
        await room.localParticipant.setMicrophoneEnabled(microphone);

        this.#settings.deafen = deafen;
        // zz: let everyone see the headphones icon (our API fork)
        this.channel()
          ?.setDeafened(this.#settings.deafen)
          .catch(() => {});
        if (fromMute) {
          this.#settings.micOn = room.localParticipant.isMicrophoneEnabled;
        }
        if (this.#settings.deafen) {
          this.sound.playSound("deafen");
        } else {
          this.sound.playSound("undeafen");
        }
      } catch (e) {
        this.onErr(e);
      }
    });
  }

  toggleMute() {
    if (this.#settings.deafen) return this.toggleDeafen(true);
    return this.#queueMic(async () => {
      // deafened while this waited in the queue
      if (this.#settings.deafen) return;
      try {
        const room = this.room();
        if (!room) throw "invalid state";
        await room.localParticipant.setMicrophoneEnabled(!this.#settings.micOn);

        this.#settings.micOn = room.localParticipant.isMicrophoneEnabled;

        if (this.#settings.micOn) {
          this.sound.playSound("unmute");
        } else {
          this.sound.playSound("mute");
        }
      } catch (e) {
        this.onErr(e);
      }
    });
  }

  async toggleCamera() {
    try {
      const room = this.room();
      if (!room) throw "invalid state";
      await room.localParticipant.setCameraEnabled(
        !room.localParticipant.isCameraEnabled,
      );

      this.#setVideo(room.localParticipant.isCameraEnabled);
    } catch (e) {
      this.onErr(e);
    }
  }

  /**
   * Get the enabled screen share qualities. "low" will always be enabled.
   * Each screen share quality is checked against the limit if the limit is available on the client.
   *
   * TODO: Translate the fullNames here, I can't figure out how to do it.
   *
   * @param name The name of the screen share quality to get
   * @returns A partial record of ScreenShareQualityName to ScreenShareQuality. Will always contain "low" quality.
   */
  getEnabledScreenShareQualities(): Partial<
    Record<ScreenShareQualityName, ScreenShareQuality>
  > {
    // Always enable low
    const qualities: Partial<
      Record<ScreenShareQualityName, ScreenShareQuality>
    > = {
      low: {
        name: "low",
        resolution: ScreenSharePresets.h720fps30.resolution,
        fullName: `720p 30FPS`,
        contentHint: "motion",
        encoding: ScreenSharePresets.h720fps30.encoding,
      },
      // zz: 720p at 60 fps for fast games on weaker uplinks
      low60: {
        name: "low60",
        resolution: { width: 1280, height: 720, frameRate: 60 },
        fullName: `720p 60FPS`,
        contentHint: "motion",
        encoding: { maxBitrate: 3_000_000, maxFramerate: 60 },
      },
    };

    const limit = this.limits().video_resolution;

    // TODO: Add more resolutions to stream from if they're enabled. May tie into premium users in the future?
    if (
      (limit[0] === 0 || limit[0] >= 1920) &&
      (limit[1] === 0 || limit[1] >= 1080)
    ) {
      qualities.high = {
        name: "high",
        resolution: ScreenSharePresets.h1080fps30.resolution,
        fullName: `1080p 30FPS`,
        contentHint: "motion",
        encoding: ScreenSharePresets.h1080fps30.encoding,
      };
      qualities.high60 = {
        name: "high60",
        resolution: SCREEN_SHARE_1080P60.resolution,
        fullName: `1080p 60FPS`,
        contentHint: "motion",
        encoding: SCREEN_SHARE_1080P60.encoding,
      };
      // zz: no "source 5 fps" text mode, nobody streams documents here
    }

    if (
      (limit[0] === 0 || limit[0] >= 2560) &&
      (limit[1] === 0 || limit[1] >= 1440)
    ) {
      qualities.ultra = {
        name: "ultra",
        resolution: SCREEN_SHARE_1440P30.resolution,
        fullName: `1440p 30FPS`,
        contentHint: "motion",
        encoding: SCREEN_SHARE_1440P30.encoding,
      };
      qualities.ultra60 = {
        name: "ultra60",
        resolution: SCREEN_SHARE_1440P60.resolution,
        fullName: `1440p 60FPS`,
        contentHint: "motion",
        encoding: SCREEN_SHARE_1440P60.encoding,
      };
    }

    return qualities;
  }

  async toggleScreenshare() {
    const room = this.room();
    if (!room) throw "invalid state";

    if (this.screenshare()) {
      await room.localParticipant.setScreenShareEnabled(false);

      this.#setScreenshare(room.localParticipant.isScreenShareEnabled);

      this.sound.playSound("streamEnd");
    } else {
      // Exit fullscreen before starting a screen share (screen picker cannot show in fullscreen)
      if (document.fullscreenElement) document.exitFullscreen();
      const qualities = this.getEnabledScreenShareQualities();
      let screenPickerQualityName: ScreenShareQualityName | undefined;
      let screenPickerAudio: boolean | undefined;
      // zz: cancelling the picker rejects getDisplayMedia ("Invalid capture
      // constraints" from Electron) - that is not an error worth a dialog
      let screenPickerCancelled = false;

      // Register the modal on screen picker handler if it exists
      if (window.native && window.native.onceScreenPicker) {
        window.native.onceScreenPicker((sources) => {
          this.openModal({
            type: "screen_share_picker",
            onCancel: () => {
              screenPickerCancelled = true;
              window.native.screenPickerCallback(-1, false);
            },
            callback: (
              idx: number,
              qualityName: ScreenShareQualityName,
              audio: boolean,
            ) => {
              window.native.screenPickerCallback(idx, audio);
              screenPickerQualityName = qualityName;
              screenPickerAudio = audio;
            },
            sources: sources,
            qualities: Object.keys(qualities).map((k) => {
              const v = qualities[k as ScreenShareQualityName]!;
              return { name: k, fullName: v.fullName };
            }),
          });
        });
      }

      try {
        const chosenQuality =
          this.getEnabledScreenShareQualities()[
            this.#settings.screenShareQuality || "low"
          ];
        const localTrack = await room.localParticipant.setScreenShareEnabled(
          true,
          {
            resolution: chosenQuality?.resolution,
            audio: {
              autoGainControl: false,
              echoCancellation: false,
              noiseSuppression: false,
              voiceIsolation: false,
              restrictOwnAudio: true,
            },
          },
          {
            screenShareEncoding: chosenQuality?.encoding,
            // games: keep motion smooth
            degradationPreference: "maintain-framerate",
          },
        );

        const screenAudioTrack = room.localParticipant.getTrackPublication(
          Track.Source.ScreenShareAudio,
        );

        this.#setScreenshare(room.localParticipant.isScreenShareEnabled);

        if (localTrack) {
          // This event is only fired if the screen share is ended by closing the window being streamed.
          // This catches the ending and disables screen sharing on our side. If this weren't here,
          // livekit would still share stream audio after closing the window being streamed.
          localTrack.on("ended", () => {
            this.toggleScreenshare();
            const oldAudioTrack = room.localParticipant.getTrackPublication(
              Track.Source.ScreenShareAudio,
            );
            if (oldAudioTrack && oldAudioTrack.track) {
              room.localParticipant.unpublishTrack(oldAudioTrack.track);
            }
          });

          const callback = async (
            qualityName: ScreenShareQualityName,
            audio: boolean,
          ) => {
            const quality = qualities[qualityName] || qualities.low!;

            if (localTrack.videoTrack) {
              await localTrack.videoTrack.applyScreenShareConstraints(
                {
                  resolution: {
                    frameRate: quality.resolution.frameRate,
                    width: quality.resolution.width,
                    height: quality.resolution.height,
                  },
                  contentHint: quality.contentHint,
                },
                quality.encoding,
              );
              if (!audio && screenAudioTrack?.track) {
                room.localParticipant.unpublishTrack(screenAudioTrack.track);
              }
              this.sound.playSound("streamStart");
            }
          };

          if (screenPickerQualityName) {
            callback(
              screenPickerQualityName || "low",
              screenPickerAudio || false,
            );
          } else if (this.#settings.screenShareQualityAsk) {
            if (Object.keys(qualities).length > 1) {
              localTrack.pauseUpstream();
              screenAudioTrack?.pauseUpstream();
              this.openModal({
                onCancel: async () => {
                  await room.localParticipant.setScreenShareEnabled(false);
                  this.#setScreenshare(
                    room.localParticipant.isScreenShareEnabled,
                  );
                },
                type: "screen_share_settings",
                trackReference: {
                  participant: room.localParticipant,
                  publication: localTrack,
                  source: Track.Source.ScreenShare,
                },
                qualities: Object.keys(qualities).map((k) => {
                  const v = qualities[k as ScreenShareQualityName]!;
                  return { name: k, fullName: v.fullName };
                }),
                audio: !!screenAudioTrack,
                callback: async (qualityName, audio) => {
                  callback(qualityName, audio);
                  localTrack.resumeUpstream();
                  if (audio) {
                    screenAudioTrack?.resumeUpstream();
                  }
                },
              });
            } else {
              callback(
                this.#settings.screenShareQuality || "low",
                this.#settings.screenShareAudio,
              );
            }
          }
        }
      } catch (e) {
        if (!screenPickerCancelled) this.onErr(e);
      }
    }
  }

  resetLayout() {
    this.#setLayout();
  }

  toggleLayout(type: VoiceLayout) {
    this.#setLayout((l) => (l === type ? undefined : type));
  }

  trackId(t: TrackReferenceOrPlaceholder) {
    return `${t.source}_${t.participant.sid}`;
  }

  toggleFocus(t?: TrackReferenceOrPlaceholder) {
    const id = t ? this.trackId(t) : undefined;
    this.#setFocus(
      this.focusId() === id || this.vidTracks().length < 2 ? undefined : id,
    );
  }

  isFocus(t: TrackReferenceOrPlaceholder) {
    return this.trackId(t) === this.focusId();
  }

  focusTrack() {
    const id = this.focusId();
    return id
      ? this.vidTracks().find((t) => this.trackId(t) === id)
      : undefined;
  }

  toggleShowBar() {
    this.#setShowBar((s) => !s);
  }

  getConnectedUser(userId: string) {
    return this.room()?.getParticipantByIdentity(userId);
  }

  showCard(channel: Channel) {
    return (
      channel.isVoice &&
      (this.channel()?.id === channel.id ||
        channel.type === "TextChannel" ||
        !!channel.voiceParticipants.size)
    );
  }

  getMicrophoneTrack(): LocalTrackPublication | undefined {
    const track = this.room()?.localParticipant.getTrackPublication(
      Track.Source.Microphone,
    );
    return track;
  }

  get listenPermission() {
    return !!this.channel()?.havePermission("Listen");
  }

  get speakingPermission() {
    return !!this.channel()?.havePermission("Speak");
  }

  private onErr(e: unknown) {
    if ((e as Error).name !== "NotAllowedError")
      this.openModal({ type: "error2", error: e });
  }
}

const voiceContext = createContext<Voice>(null as unknown as Voice);

/**
 * Mount global voice context and room audio manager
 */
export function VoiceContext(props: { children: JSX.Element }) {
  const state = useState();
  const modals = useModals();
  const sound = useSound();
  const device = useDevice();
  const voice = new Voice(state.voice, modals, sound, device);

  return (
    <voiceContext.Provider value={voice}>
      <RoomContext.Provider value={voice.room}>
        <VoiceCallCardContext>{props.children}</VoiceCallCardContext>
        <InRoom>
          <RoomAudioManager />
        </InRoom>
      </RoomContext.Provider>
    </voiceContext.Provider>
  );
}

export const useVoice = () => useContext(voiceContext);
