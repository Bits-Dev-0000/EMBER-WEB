export type Platform = 'windows' | 'linux' | 'macos';

export interface Download {
  label: string;
  archive: string;
  url: string;
}

export const RELEASE_VERSION: string;
export const DOWNLOADS: {
  windows: Download;
  linux: Download;
};
export const CHECKSUMS_URL: string;
export function detectPlatform(): Platform;
