import { createContext, JSXElement, useContext } from "solid-js";

import { Sounds, TypeSounds, useState } from "@revolt/state";
import deafen from "./sounds/deafen.wav";
import message from "./sounds/message_sound.wav";
import mute from "./sounds/mute.wav";
import undeafen from "./sounds/undeafen.wav";
import unmute from "./sounds/unmute.wav";
import userJoinVoice from "./sounds/user_join_voice.wav";
import userLeaveVoice from "./sounds/user_leave_voice.wav";

// Only expose events with a real Soft clip. Keep legacy preferences in the store.
const clips = {
  deafen,
  message,
  mute,
  undeafen,
  unmute,
  userJoinVoice,
  userLeaveVoice,
} satisfies Partial<Record<keyof TypeSounds, string>>;

export type SoundKey = keyof typeof clips;

export class SoundController {
  constructor(private readonly soundState: Sounds) {}

  playSound(sound: SoundKey, preview = false): boolean {
    if (!preview && !this.soundState.enabled(sound)) return false;

    const audio = new Audio(clips[sound]);
    // Match the default listening level in the Soft preview.
    audio.volume = 0.45;
    audio.play().catch((error) => {
      // A browser can block autoplay until the first user interaction.
      if (error.name !== "NotAllowedError")
        console.warn("Sound playback failed", sound, error);
    });
    return true;
  }
}

const soundContext = createContext(null! as SoundController);

export function SoundContext(props: { children: JSXElement }) {
  const { sounds } = useState();

  const controller = new SoundController(sounds);

  return (
    <soundContext.Provider value={controller}>
      {props.children}
    </soundContext.Provider>
  );
}

export function useSound(): SoundController {
  return useContext(soundContext);
}
