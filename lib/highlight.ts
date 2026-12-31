import { bundledLanguages, createHighlighter, type Highlighter } from 'shiki';

const PLAIN_LANGUAGES = new Set(['', 'text', 'console', 'powershell', 'ebnf']);

const LANGUAGE_ALIASES: Record<string, string> = {
  ember: 'rust',
  rs: 'rust',
  sh: 'bash',
  shell: 'bash',
  md: 'markdown',
};

let highlighterPromise: Promise<Highlighter> | null = null;
const loaded = new Set<string>();

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark'],
      langs: ['rust', 'bash', 'toml', 'json', 'markdown'],
    });
  }
  return highlighterPromise;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plain(code: string): string {
  return `<pre class="shiki-plain"><code>${escapeHtml(code)}</code></pre>`;
}

export function normalizeLanguage(language: string): string {
  const raw = (language || '').toLowerCase();
  if (PLAIN_LANGUAGES.has(raw)) return 'text';
  return LANGUAGE_ALIASES[raw] ?? raw;
}

export async function highlightCode(code: string, language: string): Promise<string> {
  const raw = (language || '').toLowerCase();
  if (PLAIN_LANGUAGES.has(raw)) return plain(code);

  const lang = LANGUAGE_ALIASES[raw] ?? raw;
  if (!(lang in bundledLanguages)) return plain(code);

  try {
    const highlighter = await getHighlighter();
    if (!loaded.has(lang)) {
      await highlighter.loadLanguage(lang as Parameters<Highlighter['loadLanguage']>[0]);
      loaded.add(lang);
    }
    return highlighter.codeToHtml(code, { lang, theme: 'github-dark' });
  } catch {
    return plain(code);
  }
}

export async function highlightSnippets<K extends string>(
  snippets: Record<K, string>,
  languageFor: (key: K) => string,
): Promise<Record<K, string>> {
  const entries = await Promise.all(
    (Object.keys(snippets) as K[]).map(async (key) => [key, await highlightCode(snippets[key], languageFor(key))] as const),
  );
  return Object.fromEntries(entries) as Record<K, string>;
}
