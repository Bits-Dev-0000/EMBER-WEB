'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DOWNLOADS, detectPlatform, type Platform } from '@/lib/downloads';

export default function PlatformDownloadButton({
  className = 'rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400',
}: {
  className?: string;
}) {
  const [platform, setPlatform] = useState<Platform>('linux');

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  if (platform === 'macos') {
    return (
      <Link href="/install#source-build" className={className}>
        Install Ember &amp; Forge
      </Link>
    );
  }

  const download = DOWNLOADS[platform];

  return (
    <a href={download.url} download className={className}>
      Download for {download.label.split(' ')[0]}
    </a>
  );
}
