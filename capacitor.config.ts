interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    url?: string;
    cleartext?: boolean;
    androidScheme?: string;
  };
  android?: {
    allowMixedContent?: boolean;
    backgroundColor?: string;
  };
  plugins?: Record<string, unknown>;
}

const liveUrl = process.env.AURA_CAPACITOR_URL?.trim();

const config: CapacitorConfig = {
  appId: "app.aura.music",
  appName: "AURA",
  webDir: "capacitor-shell",
  server: {
    androidScheme: "https",
    ...(liveUrl ? { url: liveUrl } : {}),
  },
  android: {
    backgroundColor: "#07090E",
  },
  plugins: {
    Filesystem: {
      iosIsDocumentPickerEnabled: true,
    },
  },
};

export default config;
