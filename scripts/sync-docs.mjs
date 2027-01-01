import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bitRoot = resolve(siteRoot, '..');

const DOCS = {
  ember: {
    'overview.md': {
      source: 'EMBER/README.md',
      title: 'Ember overview',
      description: 'Highlights, language at a glance, build steps, CLI usage, examples, and current limits.',
    },
    'language.md': {
      source: 'EMBER/docs/LANGUAGE.md',
      title: 'Language guide',
      description: 'A complete tour of values, bindings, functions, composites, generics, traits, modules, and diagnostics.',
    },
    'syntax.md': {
      source: 'EMBER/docs/SYNTAX.md',
      title: 'Syntax reference',
      description: 'Lexical rules, grammar, precedence, and statement and error rules.',
    },
    'type-system.md': {
      source: 'EMBER/docs/TYPE_SYSTEM.md',
      title: 'Type system',
      description: 'Primitive and composite types, inference, generics, traits, operators, and checking.',
    },
    'memory-model.md': {
      source: 'EMBER/docs/MEMORY_MODEL.md',
      title: 'Memory model',
      description: 'Mutable value semantics: Copy vs non-Copy, moves, borrows, and control-flow merging.',
    },
    'concurrency.md': {
      source: 'EMBER/docs/CONCURRENCY.md',
      title: 'Concurrency',
      description: 'Tasks, cancellation, timeouts, channels, structured scopes, thread pools, sync primitives, and limits.',
    },
    'stdlib.md': {
      source: 'EMBER/docs/STDLIB.md',
      title: 'Standard library',
      description: 'The eleven embedded std:: modules: files, I/O, collections, strings, networking, time, processes, environment, shared state, tasks, and errors.',
    },
    'compiler.md': {
      source: 'EMBER/docs/COMPILER.md',
      title: 'Compiler architecture',
      description: 'Pipeline, crates, modules, diagnostics, code generation, and the emberc CLI.',
    },
    'examples.md': {
      source: 'EMBER/examples/README.md',
      title: 'Examples',
      description: 'Runnable example index, expected output highlights, and a syntax quick reference.',
    },
  },
  forge: {
    'overview.md': {
      source: 'FORGE/README.md',
      title: 'Forge overview',
      description: 'One toolchain, one command: features, quick start, manifest, lockfile, and architecture.',
    },
    'cli.md': {
      source: 'FORGE/docs/CLI.md',
      title: 'CLI reference',
      description: 'Every forge command, compiler discovery order, test and doc through emberc, and exit codes.',
    },
    'package-manager.md': {
      source: 'FORGE/docs/PACKAGE_MANAGER.md',
      title: 'Package manager',
      description: 'Resolution, install workflow, version requirements, cache, and current limits.',
    },
    'manifest.md': {
      source: 'FORGE/docs/MANIFEST.md',
      title: 'Manifest (Forge.toml)',
      description: 'Package, dependency, and build tables plus validation rules.',
    },
    'lockfile.md': {
      source: 'FORGE/docs/LOCKFILE.md',
      title: 'Lockfile (forge.lock)',
      description: 'Reproducible dependency records and checksum rules.',
    },
    'registry.md': {
      source: 'FORGE/docs/REGISTRY.md',
      title: 'Package registry',
      description: 'Local registry directory, index format, payload integrity, and git sync.',
    },
    'architecture.md': {
      source: 'FORGE/docs/ARCHITECTURE.md',
      title: 'Architecture',
      description: 'Workspace crates, data flow, error handling, and build constraints.',
    },
  },
};

const ORDER = {
  ember: ['overview', 'language', 'syntax', 'type-system', 'memory-model', 'concurrency', 'compiler', 'examples'],
  forge: ['overview', 'cli', 'package-manager', 'manifest', 'lockfile', 'registry', 'architecture'],
};

const SECTION_META = {
  ember: { title: 'Ember language' },
  forge: { title: 'Forge toolchain' },
};

const contentRoot = resolve(siteRoot, 'content/docs');

function yamlString(value) {
  return JSON.stringify(value);
}

function withFrontmatter(text, title, description) {
  const h1 = /^#\s+(.+?)\r?\n+/.exec(text);
  const body = h1 ? text.slice(h1[0].length) : text;
  const cleanTitle = title || (h1 ? h1[1].replace(/[^\x20-\x7e]+/g, '').replace(/\s+/g, ' ').trim() : 'Untitled');
  return `---\ntitle: ${yamlString(cleanTitle)}\ndescription: ${yamlString(description)}\n---\n\n${body.trimStart()}`;
}

let count = 0;
for (const [section, files] of Object.entries(DOCS)) {
  const targetDir = resolve(contentRoot, section);
  await rm(targetDir, { recursive: true, force: true });
  await mkdir(targetDir, { recursive: true });
  for (const [slug, meta] of Object.entries(files)) {
    let text = await readFile(resolve(bitRoot, meta.source), 'utf8');
    // Link the Forge README's Ember repo reference back to the site home page.
    text = text.replace(
      /\[Ember\]\((?:https:\/\/github\.com\/(?:YOUR_USERNAME\/ember-lang|Bits-Dev-0000\/EMBER))\)/,
      '[Ember](/)',
    );
    await writeFile(resolve(targetDir, slug), withFrontmatter(text, meta.title, meta.description));
    count += 1;
  }
  await writeFile(
    resolve(targetDir, 'meta.json'),
    `${JSON.stringify({ ...SECTION_META[section], pages: ORDER[section] }, null, 2)}\n`,
  );
}

const examplesRoot = resolve(siteRoot, 'content/examples');
await rm(examplesRoot, { recursive: true, force: true });
await cp(resolve(bitRoot, 'EMBER/examples'), examplesRoot, { recursive: true });

console.log(`Synced ${count} docs and the Ember examples into ${siteRoot}.`);
