export interface Episode {
  id: string;
  season: number;
  episode: number;
  title: string;
  subtitle?: string;
  duration: number;
  quality: string;
  streamUrl: string;
  posterUrl: string;
  thumbnailsVtt?: string;
}

export interface WatchRecord {
  episodeId: string;
  currentTime: number;
  duration: number;
  watched: boolean;
  updatedAt: number;
}

export interface PlayerCallbacks {
  onTimeUpdate: (episodeId: string, currentTime: number, duration: number) => void;
  onEpisodeEnd: (episodeId: string) => void;
  onSelectEpisode: (episodeId: string) => void;
  onToggleTheater?: (isTheater: boolean) => void;
}
