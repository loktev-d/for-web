import { createSignal } from "solid-js";

/**
 * zz: sections of the phone layout, one per tab bar button
 */
export type MobileTab = "servers" | "home" | "mentions" | "you";

const [tab, setTab] = createSignal<MobileTab>("home");
const [lastServerId, setLastServerId] = createSignal<string>();

/**
 * Currently open tab of the phone layout
 */
export const mobileTab = tab;

/**
 * Switch the phone layout to another tab
 */
export const setMobileTab = setTab;

/**
 * Server shown when the "Servers" tab is opened from elsewhere
 */
export const mobileLastServer = lastServerId;
export const setMobileLastServer = setLastServerId;
