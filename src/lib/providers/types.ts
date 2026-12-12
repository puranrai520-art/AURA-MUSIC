import { Track } from "@/types/music";

export interface AudioProvider {
  name: string;
  canDownload: boolean;
  getTrending: (limit?: number) => Promise<Track[]>;
  search: (query: string, limit?: number) => Promise<Track[]>;
}

