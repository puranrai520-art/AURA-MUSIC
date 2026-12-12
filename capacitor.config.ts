interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: string;
  };
  plugins?: Record<string, unknown>;
}

const config: CapacitorConfig = {
  appId: "app.aether.obsidian",
  appName: "AETHER",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
  plugins: {
    Filesystem: {
      iosIsDocumentPickerEnabled: true,
    },
  },
};

export default config;
