import { Capacitor, registerPlugin } from "@capacitor/core";

export interface AuraAudioFocusPluginInterface {
  requestPlay(options: { title: string; artist: string }): Promise<{ granted: boolean }>;
  notifyPaused(options: { title: string; artist: string }): Promise<void>;
  releaseFocus(): Promise<void>;
  addListener(
    eventName: "audioFocusChange",
    listenerFunc: (event: { state: "pause" | "duck" | "resume"; reason?: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
  addListener(
    eventName: "mediaControlAction",
    listenerFunc: (event: { action: "toggle" | "next" }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const AuraAudioFocus = registerPlugin<AuraAudioFocusPluginInterface>("AuraAudioFocus");

let listenersInitialized = false;

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export async function requestNativePlay(title: string, artist: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await AuraAudioFocus.requestPlay({ title, artist });
  } catch {
    // Ignore on unsupported WebView contexts
  }
}

export async function notifyNativePaused(title: string, artist: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await AuraAudioFocus.notifyPaused({ title, artist });
  } catch {
    // Ignore on unsupported WebView contexts
  }
}

export function initNativeAudioListeners(handlers: {
  onFocusPause: () => void;
  onFocusDuck: () => void;
  onFocusResume: () => void;
  onRemoteToggle: () => void;
  onRemoteNext: () => void;
}) {
  if (listenersInitialized || !isNativeAndroid()) return;
  listenersInitialized = true;

  try {
    void AuraAudioFocus.addListener("audioFocusChange", (ev) => {
      if (ev.state === "pause") handlers.onFocusPause();
      else if (ev.state === "duck") handlers.onFocusDuck();
      else if (ev.state === "resume") handlers.onFocusResume();
    });

    void AuraAudioFocus.addListener("mediaControlAction", (ev) => {
      if (ev.action === "toggle") handlers.onRemoteToggle();
      else if (ev.action === "next") handlers.onRemoteNext();
    });
  } catch {
    // Ignore listener registration errors outside native shell
  }
}
