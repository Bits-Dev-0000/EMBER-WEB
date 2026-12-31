export const RELEASE_VERSION = '0.1.0';

const windowsArchive = `ember-${RELEASE_VERSION}-x86_64-pc-windows-gnu.zip`;
const linuxArchive = `ember-${RELEASE_VERSION}-x86_64-unknown-linux-musl.tar.gz`;

export const DOWNLOADS = {
  windows: {
    label: 'Windows x64',
    archive: windowsArchive,
    url: `/downloads/${windowsArchive}`,
  },
  linux: {
    label: 'Linux x64',
    archive: linuxArchive,
    url: `/downloads/${linuxArchive}`,
  },
};

export const CHECKSUMS_URL = '/downloads/SHA256SUMS';

export function detectPlatform() {
  if (typeof navigator === 'undefined') return 'linux';
  const name = `${navigator.userAgentData?.platform ?? ''} ${navigator.platform ?? ''} ${navigator.userAgent ?? ''}`.toLowerCase();
  if (name.includes('win')) return 'windows';
  if (name.includes('mac') || name.includes('iphone') || name.includes('ipad') || name.includes('darwin')) return 'macos';
  return 'linux';
}
