export interface DocMeta {
  slug: string;
  title: string;
  summary: string;
}

export interface Chapter {
  label: string;
  docs: DocMeta[];
}

export interface Section {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  chapters?: Chapter[];
  docs: DocMeta[];
}

export interface DocEntry extends DocMeta {
  section: string;
  sectionLabel: string;
}

export const BOOK_CHAPTERS: Chapter[] = [
  {
    label: 'Front Matter',
    docs: [
      { slug: 'foreword', title: 'Foreword', summary: 'What Ember is, who this book is for, and how to read it.' },
      { slug: 'introduction', title: 'Introduction', summary: 'The problem Ember solves, its design priorities, and the shape of the toolchain.' },
    ],
  },
  {
    label: '1. Getting Started',
    docs: [
      { slug: 'installation', title: '1.1 Installation', summary: 'Download Ember and Forge, verify the archives, install, and confirm the toolchain works.' },
      { slug: 'hello-ember', title: '1.2 Your First Ember Program', summary: 'Write, compile, and run a standalone .emb file with emberc.' },
      { slug: 'hello-forge', title: '1.3 Your First Forge Project', summary: 'Create a Forge project, inspect its manifest, and run it from source to binary.' },
    ],
  },
  {
    label: '2. A First Complete Program',
    docs: [
      { slug: 'first-program', title: '2. A First Complete Program', summary: 'A small multi-function program that ties values, control flow, structs, and output together.' },
    ],
  },
  {
    label: '3. Common Programming Concepts',
    docs: [
      { slug: 'variables', title: '3.1 Variables and Mutability', summary: 'let and var bindings, shadowing, mutability, and the move rules attached to names.' },
      { slug: 'data-types', title: '3.2 Data Types', summary: 'Int, Float, Bool, Unit, String, arrays, and why Ember has no implicit conversions.' },
      { slug: 'functions', title: '3.3 Functions and Comments', summary: 'Function declarations, return values, statement separation, and comments.' },
      { slug: 'control-flow', title: '3.4 Control Flow', summary: 'if/else, while, and match statements, plus what Ember deliberately leaves out.' },
    ],
  },
  {
    label: '4. Ownership and Value Semantics',
    docs: [
      { slug: 'ownership', title: '4. Ownership and Value Semantics', summary: 'Copy and non-Copy values, moves, inferred borrowing, and flow-sensitive checking.' },
    ],
  },
  {
    label: '5. Structs',
    docs: [
      { slug: 'structs', title: '5. Structs', summary: 'Named product types, construction, fields, methods, and value-semantics costs.' },
    ],
  },
  {
    label: '6. Enums and Pattern Matching',
    docs: [
      { slug: 'enums', title: '6. Enums and Pattern Matching', summary: 'Tagged unions, constructors, match arms, and the current limits of matching.' },
    ],
  },
  {
    label: '7. Modules and Files',
    docs: [
      { slug: 'modules', title: '7. Modules and Files', summary: 'import declarations, separate files, name rewriting, and cycle rejection.' },
    ],
  },
  {
    label: '8. Standard Library Modules',
    docs: [
      { slug: 'stdlib', title: '8. Standard Library Modules', summary: 'The eleven embedded std:: modules: files, I/O, collections, strings, networking, time, processes, environment, shared state, tasks, and errors.' },
    ],
  },
  {
    label: '9. Arrays and Strings',
    docs: [
      { slug: 'arrays-strings', title: '9. Arrays and Strings', summary: 'Dynamic arrays, push rules, string concatenation and length, and ownership interactions.' },
    ],
  },
  {
    label: '10. Generics',
    docs: [
      { slug: 'generics', title: '10. Generics', summary: 'Generic structs, enums, and functions, monomorphization, and trait bounds.' },
    ],
  },
  {
    label: '11. Traits and Closures',
    docs: [
      { slug: 'traits-closures', title: '11. Traits and Closures', summary: 'Trait declarations and impl blocks, function values, closures, and capture rules.' },
    ],
  },
  {
    label: '12. Testing with Forge',
    docs: [
      { slug: 'testing', title: '12. Testing with Forge', summary: 'Writing test_* functions, running forge test with the real Ember compiler, and using assert.' },
    ],
  },
  {
    label: '13. Errors and Diagnostics',
    docs: [
      { slug: 'errors', title: '13. Errors and Diagnostics', summary: 'How Ember reports errors, diagnostics format, and how to design around them.' },
    ],
  },
  {
    label: '14. Runtime and Performance',
    docs: [
      { slug: 'runtime-performance', title: '14. Runtime and Performance', summary: 'The embedded runtime, native threads, clones, and the cost model of the current compiler.' },
    ],
  },
  {
    label: '15. Concurrency',
    docs: [
      { slug: 'concurrency', title: '15. Concurrency', summary: 'Tasks, cancellation, timeouts, channels, scopes, thread pools, and sync primitives.' },
    ],
  },
  {
    label: '16. Packages and Toolchain',
    docs: [
      { slug: 'packages-toolchain', title: '16. Packages and Toolchain', summary: 'Forge.toml, forge.lock, registry resolution, cache, and installing Ember tools.' },
    ],
  },
  {
    label: '17. Inside the Compiler',
    docs: [
      { slug: 'compiler', title: '17. Inside the Compiler', summary: 'The lex, parse, import, type, ownership, and code generation pipeline behind emberc.' },
    ],
  },
  {
    label: 'Appendices',
    docs: [
      { slug: 'keywords', title: 'Appendix A: Keywords and Syntax', summary: 'Reserved words, identifiers, literals, comments, and statement separation.' },
      { slug: 'operators', title: 'Appendix B: Operators', summary: 'Operator groups, precedence, associativity, and supported numeric operations.' },
      { slug: 'builtins', title: 'Appendix C: Built-in Functions', summary: 'The nine builtins, their exact argument rules, and their return types.' },
      { slug: 'diagnostics', title: 'Appendix D: Diagnostics Reference', summary: 'Diagnostic format, phases, spans, and exit codes.' },
      { slug: 'emberc-cli', title: 'Appendix E: emberc CLI', summary: 'Commands, flags, output paths, environment variables, and rustc discovery.' },
      { slug: 'forge-cli', title: 'Appendix F: forge CLI', summary: 'Every Forge command, built-in evaluator differences, and exit behavior.' },
      { slug: 'known-limits', title: 'Appendix G: Known Limits and Roadmap', summary: 'Current language and toolchain gaps, workarounds, and where changes are most likely.' },
    ],
  },
];

export const SECTIONS: Section[] = [
  {
    id: 'book',
    label: 'The Ember Book',
    shortLabel: 'Book',
    description: 'A guided path through Ember, Forge, and the decisions behind them, with pros, cons, and consequences.',
    chapters: BOOK_CHAPTERS,
    docs: BOOK_CHAPTERS.flatMap((chapter) => chapter.docs),
  },
  {
    id: 'ember',
    label: 'Ember language',
    shortLabel: 'Ember',
    description: 'The language, its type system, memory model, concurrency, and compiler.',
    docs: [
      {
        slug: 'overview',
        title: 'Ember overview',
        summary: 'Highlights, language at a glance, build steps, CLI usage, examples, and current limits.',
      },
      {
        slug: 'language',
        title: 'Language guide',
        summary: 'A complete tour of values, bindings, functions, composites, generics, traits, modules, and diagnostics.',
      },
      {
        slug: 'syntax',
        title: 'Syntax reference',
        summary: 'Lexical rules, grammar, precedence, and statement and error rules.',
      },
      {
        slug: 'type-system',
        title: 'Type system',
        summary: 'Primitive and composite types, inference, generics, traits, operators, and checking.',
      },
      {
        slug: 'memory-model',
        title: 'Memory model',
        summary: 'Mutable value semantics: Copy vs non-Copy, moves, borrows, and control-flow merging.',
      },
      {
        slug: 'concurrency',
        title: 'Concurrency',
        summary: 'Tasks, spawn and await, typed channels, thread-safety requirements, and limits.',
      },
      {
        slug: 'compiler',
        title: 'Compiler architecture',
        summary: 'Pipeline, crates, modules, diagnostics, code generation, and the emberc CLI.',
      },
      {
        slug: 'examples',
        title: 'Examples',
        summary: 'Runnable example index, expected output highlights, and a syntax quick reference.',
      },
    ],
  },
  {
    id: 'forge',
    label: 'Forge toolchain',
    shortLabel: 'Forge',
    description: 'The official CLI, project manager, build system, and package manager for Ember.',
    docs: [
      {
        slug: 'overview',
        title: 'Forge overview',
        summary: 'One toolchain, one command: features, quick start, manifest, lockfile, and architecture.',
      },
      {
        slug: 'cli',
        title: 'CLI reference',
        summary: 'Every forge command, compiler discovery order, built-in test subset, and exit codes.',
      },
      {
        slug: 'package-manager',
        title: 'Package manager',
        summary: 'Resolution, install workflow, version requirements, cache, and current limits.',
      },
      {
        slug: 'manifest',
        title: 'Manifest (Forge.toml)',
        summary: 'Package, dependency, and build tables plus validation rules.',
      },
      {
        slug: 'lockfile',
        title: 'Lockfile (forge.lock)',
        summary: 'Reproducible dependency records and checksum rules.',
      },
      {
        slug: 'registry',
        title: 'Package registry',
        summary: 'Local registry directory, index format, payload integrity, and git sync.',
      },
      {
        slug: 'architecture',
        title: 'Architecture',
        summary: 'Workspace crates, data flow, error handling, and build constraints.',
      },
    ],
  },
];

export const DOC_ALIASES: Record<string, string> = {
  'LANGUAGE.md': 'ember/language',
  'SYNTAX.md': 'ember/syntax',
  'TYPE_SYSTEM.md': 'ember/type-system',
  'MEMORY_MODEL.md': 'ember/memory-model',
  'CONCURRENCY.md': 'ember/concurrency',
  'COMPILER.md': 'ember/compiler',
  'PACKAGE_MANAGER.md': 'forge/package-manager',
  'MANIFEST.md': 'forge/manifest',
  'LOCKFILE.md': 'forge/lockfile',
  'REGISTRY.md': 'forge/registry',
  'ARCHITECTURE.md': 'forge/architecture',
  'CLI.md': 'forge/cli',
  'examples/README.md': 'ember/examples',
  '../examples/README.md': 'ember/examples',
  '../FORGE': 'forge/overview',
  '../FORGE/': 'forge/overview',
  '../FORGE/README.md': 'forge/overview',
};

export const ALL_DOCS: DocEntry[] = SECTIONS.flatMap((section) =>
  section.docs.map((meta) => ({
    ...meta,
    section: section.id,
    sectionLabel: section.label,
  })),
);

export function getSection(sectionId: string): Section | null {
  return SECTIONS.find((section) => section.id === sectionId) ?? null;
}

export function getDoc(sectionId: string, slug: string): DocEntry | null {
  return ALL_DOCS.find((doc) => doc.section === sectionId && doc.slug === slug) ?? null;
}

export function getNeighbours(doc: DocEntry): { previous: DocEntry | null; next: DocEntry | null } {
  const index = ALL_DOCS.findIndex((item) => item.section === doc.section && item.slug === doc.slug);
  return {
    previous: index > 0 ? ALL_DOCS[index - 1] : null,
    next: index >= 0 && index < ALL_DOCS.length - 1 ? ALL_DOCS[index + 1] : null,
  };
}

export type HrefTarget =
  | { kind: 'external'; href: string }
  | { kind: 'hash'; href: string }
  | { kind: 'internal'; href: string }
  | { kind: 'unresolved'; href?: undefined };

export function resolveHref(href: string): HrefTarget {
  if (!href) return { kind: 'unresolved' };
  if (/^(https?:|mailto:)/i.test(href)) return { kind: 'external', href };
  if (href.startsWith('#')) return { kind: 'hash', href };

  const [rawPath, hash = ''] = href.split('#');
  const path = rawPath.replace(/\\/g, '/').replace(/^\.\//, '');
  const suffix = hash ? `#${hash}` : '';

  if (path.startsWith('/')) return { kind: 'internal', href: path + suffix };
  if (/\.emb$/i.test(path)) return { kind: 'internal', href: `/examples/${path}` };
  if (path === 'LICENSE') return { kind: 'external', href: 'https://www.apache.org/licenses/LICENSE-2.0' };

  const candidate = path.replace(/^(\.\.\/)?docs\//, '').replace(/^docs\//, '');
  if (candidate === '' || candidate === 'docs' || candidate === '..') {
    return { kind: 'internal', href: `/docs${suffix}` };
  }
  const alias = DOC_ALIASES[path] ?? DOC_ALIASES[candidate];
  if (alias) return { kind: 'internal', href: `/docs/${alias}${suffix}` };

  return { kind: 'unresolved' };
}
