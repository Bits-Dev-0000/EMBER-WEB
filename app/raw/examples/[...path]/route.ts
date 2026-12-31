import { readFile } from 'node:fs/promises';
import path from 'node:path';

const EXAMPLES_ROOT = path.join(process.cwd(), 'content', 'examples');

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const safe =
    Array.isArray(segments) &&
    segments.length > 0 &&
    segments.every(
      (segment) => segment && segment !== '.' && segment !== '..' && !segment.includes('\\') && !segment.includes('/'),
    );

  if (!safe) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const filePath = path.resolve(EXAMPLES_ROOT, ...segments);
    const rootPrefix = path.resolve(EXAMPLES_ROOT) + path.sep;
    if (!filePath.startsWith(rootPrefix)) {
      return new Response('Not found', { status: 404 });
    }
    const text = await readFile(filePath, 'utf8');
    return new Response(text, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
