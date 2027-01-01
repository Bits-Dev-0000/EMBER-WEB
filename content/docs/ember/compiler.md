---
title: "Compiler architecture"
description: "Pipeline, crates, modules, diagnostics, code generation, and the emberc CLI."
---

Ember is a Rust workspace that compiles `.emb` source to a standalone native
executable by generating Rust and invoking `rustc`. There are no external
crate dependencies; everything builds offline with the Rust standard library.

## Pipeline

```text
source text (.emb)
   │
   ▼
ember-compiler (module loader)  lex + parse each file, resolve imports,
   │                            flatten + rewrite names → Program
   ▼
ember-typeck       Program → TypedProgram              (signatures, inference, monomorphization)
   │
   ▼
ember-ownership    TypedProgram → ()                   (flow-sensitive move/borrow checking)
   │
   ▼
ember-codegen      TypedProgram → Rust source          (self-contained .rs text)
   │
   ▼
rustc              Rust source → native executable
```

The module loader has no separate crate: it lives in `ember-compiler` and runs
before type checking. It parses each file with `ember-lexer` and
`ember-parser`, flattens all imported top-level declarations into one `Program`
with alias-prefixed names, and rewrites every reference to match. Type
checking, ownership, and codegen only ever see that flattened surface program
and its `TypedProgram`; they never touch files or re-resolve imports.

A program with any import, lex, parse, type, or ownership diagnostic never
reaches codegen or `rustc`.

## Workspace layout

Root `Cargo.toml` defines a virtual workspace with eight members:

| Crate | Kind | Responsibility |
| --- | --- | --- |
| `ember-ast` | lib | `Span`, `Diagnostic`, surface AST (`syntax`), typed IR (`typed`) |
| `ember-lexer` | lib | tokenizer |
| `ember-parser` | lib | recursive-descent parser |
| `ember-typeck` | lib | signature collection, inference, generics, traits, type checking |
| `ember-ownership` | lib | MVS move/borrow analysis |
| `ember-codegen` | lib | typed IR → Rust source |
| `ember-runtime` | lib | runtime helpers (print, collections, tasks, channels) embedded into generated Rust |
| `ember-compiler` | lib + bin | module loader, pipeline driver library (`ember_compiler`), `emberc` CLI |

Dependency edges:

```text
ember-ast
  ▲   ▲   ▲        ▲            ▲
  │   │   │        │            │
lexer parser typeck ownership codegen      (each depends on ember-ast)
  ▲     ▲     ▲        ▲            ▲
  └─────┴─────┴────────┴────────────┘
              ember-compiler (lib + emberc bin)

ember-runtime: no workspace dependency;
  codegen embeds its src/lib.rs text via include_str!.
```

`ember-codegen` has dev-dependencies on `ember-parser` and `ember-typeck` so
its unit tests can build typed IR from source strings. `ember-compiler`
depends on `ember-ast`, `ember-lexer`, `ember-parser`, `ember-typeck`,
`ember-ownership`, and `ember-codegen`. The runtime crate is intentionally not
linked into the compiler; it is only a source template for generated code.

## Crate APIs

### `ember-ast`

- `Span { start, end, line, col }` — `start`/`end` are character offsets;
  `line`/`col` are 1-based. `Span::new`, `Span::join` (covers first through
  second), `Span::default()` (zero span, no location).
- `Diagnostic { phase: &'static str, message: String, span: Option<Span>, file: Option<String>, help: Option<String> }`;
  `Diagnostic::new(phase, message, span)` (with `file: None, help: None`).
  Builders `.with_file(path)` and `.with_help(text)` attach a filename and a
  suggestion.
  - `Display` produces:
    - with a span whose line > 0: `error[<phase>]: <message>\n  --> <location>`
      where `<location>` is `<file>:<line>:<col>` when `file` is set, or
      `line <line>, column <col>` otherwise
    - then, when `help` is set: `\n  = help: <help>`
  - `render_colored(color: bool) -> String`: with `false`, identical to
    `Display`; with `true`, bold red `error[<phase>]`, bold message, a cyan
    `  --> ...` line, and a cyan `= help:` line. See
    [Diagnostics and color](#diagnostics-and-color).
- Surface AST (`syntax`):
  - `Program { items, structs, enums, traits, impls, imports }`, `FnDecl`,
    `Param`, `GenericParam { name, bounds, span }`, `StructDecl`,
    `FieldDecl`, `EnumDecl`, `VariantDecl`, `TraitDecl`, `TraitMethod`,
    `ImplDecl`, `ImportDecl { path, is_path, alias, span }`.
  - `TypeExpr { name, args, ret, span }`; `Block`; `Stmt` (`Let`, `Return`,
    `If`, `While`, `Match`, `Assign`, `Expr`); `IfStmt`; `ElseBranch`
    (`Block` | `If`); `MatchArm`; `Pattern`; `PatternKind` (`Wildcard`,
    `Binding`, `Variant`).
  - `Expr`; `ExprKind` (`Int`, `Float`, `Str`, `Bool`, `Var`, `Call`,
    `Array`, `StructLit`, `Field`, `Index`, `MethodCall`, `Closure`,
    `Unary`, `Binary`, `Try`); `Call` carries optional explicit `type_args`;
    `Try` is postfix `?`. `UnaryOp` (`Neg`, `Not`); `BinOp` (13 variants,
    with `symbol`).
- Typed IR (`typed`):
  - `LocalId = u32`.
  - `Type` (`Int`, `Float`, `Bool`, `String`, `Unit`, `Array`, `Struct`,
    `Enum`, `Fn { params, ret }`, `Channel`, `Task`, `Var`), with `is_copy`,
    `name`, `mangled_name`, `from_name`, and `Display`. `Type::Var` exists only
    inside the type checker; finished IR has concrete types.
  - `TypedProgram { fns, structs, enums }`, `TypedStruct`, `TypedField`,
    `TypedEnum`, `TypedVariant`, `TypedFn`, `TypedParam`, `TypedBlock`,
    `TypedStmt` (`Let`, `Return`, `If`, `While`, `Match`, `Assign`, `Expr`),
    `AssignTarget` (`Local`, `Field`, `Index`), `TypedIf`, `TypedElse`,
    `TypedMatchArm`, `TypedPattern`, `TypedPatternKind`, `TypedExpr { kind, ty,
    span }`.
  - `TypedExprKind`: `Int`, `Float`, `Str`, `Bool`, `Unit`, `Local`, `FnRef`,
    `Closure { params, ret, body, captures }`, `Call { callee, args }`,
    `Array`, `StructLit`, `EnumLit`, `Field`, `Index`, `Borrow`, `Unary`,
    `Binary`, `Try { base, ret_ty }` (`ret_ty` is the enclosing function's
    return type).
  - `Callee` (`Builtin` | `User` | `Local`); `Builtin` (`Print`, `PrintDebug`,
    `Len`, `Push`, `Spawn`, `Await`, `Channel`, `Send`, `Recv`).

### `ember-lexer`

- `lex(source: &str) -> Result<Vec<Token>, Diagnostic>`
- `Token { kind: TokenKind, span: Span }`; the token stream always ends with
  `TokenKind::Eof`.
- `TokenKind` covers `Ident`, `Int(i64)`, `Float(f64)`, `Str(String)`,
  keywords (`fn`, `let`, `var`, `return`, `if`, `else`, `while`, `true`,
  `false`, `struct`, `enum`, `match`, `impl`, `trait`, `import`), contextual
  words (`as`, `for`, `self`), punctuation, and operators.
  `TokenKind::describe()` renders a human-readable form used in parser errors.
- Newlines are whitespace and are not emitted as tokens; the lexer records
  line/column on each token span, and the parser uses those to detect
  statement boundaries. Lexer diagnostics use phase `"lex"`.

### `ember-parser`

- `parse(source: &str) -> Result<Program, Diagnostic>` (lex + parse)
- `parse_tokens(tokens: &[Token]) -> Result<Program, Diagnostic>` (tokens must
  end with `Eof`)
- Recursive-descent, one diagnostic at a time (stops at first error).
- Handles top-level `fn`, `struct`, `enum`, `trait`, `impl`, and `import`;
  generics, closures, struct literals, methods, postfix chains, and `match`.
  See [`SYNTAX.md`](SYNTAX.md) for grammar, precedence, and statement
  separation rules.

### `ember-typeck`

- `check(program: &Program) -> Result<TypedProgram, Vec<Diagnostic>>`
- Collects signatures for functions, structs, enums, traits, and impls first so
  declarations can reference each other in any order; checks `main` and
  builtin redefinition. Registers overloads under internal names
  (`name`, `name__ov1`, ...) and checks default parameter expressions once in
  an empty scope.
- Infers local and expression types by unification over the full `Type`
  language (composites, arrays, closures, channels, tasks), resolves names to
  `LocalId`s, and classifies calls (`Builtin`, `User`, `Local`). Overload
  resolution tries candidates with a cloned inference state and expands
  default arguments into the typed call.
- Parses expression-style `if` into typed value blocks, and lowers nested `fn`
  declarations in the parser to immutable closure bindings.
- Monomorphizes generic functions, structs, and enums on demand per concrete
  use into mangled concrete definitions. Resolves trait/impl methods and
  operator overloads through the built-in operator traits. See
  [`TYPE_SYSTEM.md`](TYPE_SYSTEM.md).
- All diagnostics are collected with phase `"type"`; a non-empty list is
  returned as `Err` and no typed IR is produced.

### `ember-ownership`

- `check(program: &TypedProgram) -> Result<(), Vec<Diagnostic>>`
- Checks each function body independently using move/borrow modes and flow
  rules for branches, loops, match, closures, tasks, and channels (see
  [`MEMORY_MODEL.md`](MEMORY_MODEL.md)).
- Produces `phase = "ownership"` diagnostics; returns all collected
  diagnostics.

### `ember-runtime`

`src/lib.rs` is included verbatim as the text of `mod __ember_runtime` in
generated code, indented four spaces per line (`include_str!`); the crate is
not linked as a dependency. Public runtime items:

- `print<T: Display>(value: T)` / `print_debug<T: Debug>(value: T)` — print a
  value followed by a newline.
- `EmberLen` trait and `len<T: EmberLen + ?Sized>(value: &T) -> i64` — string
  length in characters or array length.
- `push<T>(values: &mut Vec<T>, value: T)`.
- `Task<T>` with `spawn<F, T>(f: F) -> Task<T>`, `join<T>(task: Task<T>) -> T`,
  `join_timeout`, `detach`, `cancel`, `is_finished`, and thread-local
  `is_cancelled`. Each task has a result slot, cancellation flag, and finished
  flag; double await panics (`task already awaited`), a child panic is
  surfaced on join (`spawned task panicked`), and `Clone` panics (`Task values
  cannot be cloned`). `Task` is non-`Copy` in Ember.
- `Channel<T>` with `channel<T>()`, `channel_bounded<T>(capacity)`,
  `send`/`try_send`/`send_timeout`, `recv`/`try_recv`/`recv_timeout`, and
  `close`: a multi-producer, multi-consumer FIFO queue built from
  `Arc<Mutex<VecDeque<T>>>` with not-empty and not-full condition variables;
  cloning/copying the handle shares it. Hard closed-channel operations panic
  (`channel closed`); the try/timeout variants return false/`None`. `Channel`
  is `Copy` in Ember.
- Structured scopes (`task_scope_new`/`attach`/`wait`/`cancel`) hold erased
  task waiters and cancellation flags in an `Int` handle registry.
- `std::sync` handles back mutexes, atomics, `RwLock<i64>`, counting
  semaphores, and barriers. `std::task` handles back a fixed worker thread
  pool with a job queue, active counter, and `wait`/`shutdown`.
- Standalone unit tests cover the runtime helpers, task lifecycle, bounded
  channels, scopes, sync primitives, the thread pool, and a concurrency
  stress test.

### `ember-compiler`

Library (`ember_compiler`):

- `parse(source) -> Result<Program, EmberError>` — lex and parse one file; does
  not flatten imports.
- `check(source) -> Result<TypedProgram, EmberError>` — parse, flatten imports
  (resolved relative to the current directory, with a virtual `<source>.emb`
  path), type-check, ownership-check.
- `check_file(path: &Path) -> Result<TypedProgram, EmberError>` — same, reading
  the root from `path` and resolving imports relative to `path`.
- `check_with_warnings(source) -> (Result<TypedProgram, EmberError>, Vec<Diagnostic>)` — like `check` and also returns non-fatal warnings.
- `check_file_with_warnings(path: &Path) -> (Result<TypedProgram, EmberError>, Vec<Diagnostic>)` — the file version, used by `emberc check`.
- `build_test_harness_file(path, output) -> Result<(), EmberError>` — builds the `emberc test` harness executable.
- `doc_file(path) -> Result<String, EmberError>` — markdown docs from `///` comments, used by `emberc doc`.
- `emit_rust(source) -> Result<String, EmberError>` — `check` + codegen.
- `emit_rust_file(path: &Path) -> Result<String, EmberError>` — `check_file` +
  codegen.
- `build(source, output: &Path) -> Result<(), EmberError>` — `emit_rust`, write
  a temp `.rs`, invoke `rustc`, remove the temp file.
- `build_file(path: &Path, output: &Path) -> Result<(), EmberError>` — same for
  a program file (imports resolve relative to the file).
- `EmberError`:
  - `Diagnostics(Vec<Diagnostic>)` — `Display` prints the diagnostics separated
    by single newlines; `render_colored(true)` joins colored diagnostics with
    newlines.
  - `Io(String)` — `Display` prints `error: <message>`.
  - `Backend(String)` — `rustc` failed; `Display` prints
    `error: Rust backend failed:\n<stderr trimmed>`.
  - `render_colored(color: bool) -> String` — with `false` identical to
    `Display`; with `true`, diagnostics use per-diagnostic ANSI rendering while
    `Io`/`Backend` wrap the whole message in bold red
    (`\x1b[1;31m...\x1b[0m`).

## Modules and imports

Before type checking, `ember-compiler` flattens every imported module into the
root `Program`:

1. Imports whose path starts with `std::` or `std/` resolve against the
   embedded standard-library sources in `std_lib.rs` (see
   [`STDLIB.md`](STDLIB.md)); they are parsed and rewritten like any other
   module under the virtual path `<std>/<name>.emb`. Any other import is
   resolved relative to the importing file's directory:
   - `import "lib/math.emb" as m` loads `lib/math.emb`. A quoted path without
     an extension gets `.emb` appended (`import "lib/math"` → `lib/math.emb`);
     a quoted path with another extension is loaded as written.
   - `import geo::vec` splits on `::`, joins the segments as a relative path,
     and replaces the extension with `.emb` → `geo/vec.emb`.
   - The default alias is the quoted path's file stem (`math` for
     `"lib/math.emb"` or `"lib/math"`) or the last `::` segment for a module
     path (`vec` for `geo::vec`). `as alias` overrides it.
   - Aliases are sanitized to identifier form: non-ASCII-alphanumeric/`_`
     characters become `_`, and a leading non-letter/underscore gets a `_`
     prefix.
2. Each import's child prefix is the parent prefix joined with the alias by
   `::` (or just the alias at the root). The canonicalized file path is loaded
   at most once and keeps the first prefix it was loaded under; later imports
   of the same file map their names to that existing prefix. An `in_progress`
   canonical-path stack detects cycles.
3. Every module (other than a root with empty prefix and no imports) is
   rewritten before merging:
   - Its own top-level functions, structs, enums, traits, and impl type/trait
     names are prefixed with the module prefix (`math::add`, `math::Pair`).
     Impl method names stay unprefixed because the type checker synthesizes
     `{type_name}::{method}`.
   - References to own functions, named types, and `Enum::Variant` names are
     qualified with the prefix. Unqualified variant names resolve through a
     map from variant name to the first enum in the module that declares it.
   - Imported qualified references are matched by their qualifier segments
     (longest qualifier first) and rewritten to the target module's prefix and
     remainder. For `import geo::vec`, both the default alias `vec` and the
     full module path `geo::vec` are registered as qualifiers. Nested imports
     produce prefixes such as `geo::vec::helper`.
   - Builtin type names (`Int`, `Float`, `Bool`, `String`, `Unit`, `Array`,
     `Fn`, `Channel`, `Task`, `Self`) are never qualified; generic type
     parameters and local bindings shadow top-level names.
4. Import failures:
   - Missing file: `phase = "import"` diagnostic at the import span,
     `cannot find module \`<path>\` (looked for <candidate>)`.
   - Cycle: `phase = "import"` diagnostic at the importing span,
     `import cycle: <canonical path> -> ... -> <canonical path>`.
   - An unreadable imported file is an `EmberError::Io` (`cannot read <path>:
     ...`), not a diagnostic. Parse errors in an imported file bubble up as the
     parser diagnostic of that file. Diagnostics carry no filename, so an
     imported file's line/column looks the same as the root file's.

The flattened `Program` has an empty `imports` list and is passed to type
checking. A single-file root with no imports takes a fast path that performs no
rewriting.

## Diagnostics and color

Each diagnostic carries a phase (`lex`, `parse`, `import`, `type`, `ownership`),
a message, and an optional span. Plain rendering:

```text
error[ownership]: use of moved value `user`
  --> src/main.emb:9:19
  |
9 |     let b = greet(user)
  |                   ^
  = help: clone it first with `clone(x)`, assign a new value, or avoid the earlier move
```

The library `Diagnostic` itself prints the message, location, and help line.
The `emberc` CLI reads the source file for each diagnostic and adds the source
snippet and caret line. Files loaded as imports tag their parse errors with the
imported file path, and file-based checks/warnings are tagged with the root
path, so import and module errors name the file. When the file cannot be read
(e.g. diagnostics from an in-memory source string), only the location line is
shown. `Diagnostic::render_colored(true)` renders the same pieces with ANSI
escapes.

Diagnostics carry one span each (no multi-span labels). Multiple diagnostics
from type checking or ownership are printed in order.

The CLI decides whether to colorize in `use_color()`:

1. `EMBER_COLOR=always` or `EMBER_COLOR=1` forces color on.
2. `EMBER_COLOR=never` or `EMBER_COLOR=0` forces color off.
3. Otherwise a non-empty `NO_COLOR` environment variable disables color.
4. Otherwise color is enabled exactly when stderr is an interactive terminal
   (`std::io::IsTerminal`). Redirected/piped stderr is therefore plain text.

Usage errors are always plain, uncolored text. `EmberError::render_colored` is
also available to library callers.

## CLI (`emberc`)

| Command | Behaviour |
| --- | --- |
| `emberc build <file.emb> [-o <output>]` | compiles to a native executable (reuses the cache when unchanged) |
| `emberc run <file.emb>` | compiles to a temp executable (cached), runs it, deletes it, returns child exit code |
| `emberc check <file.emb>` | parse, load imports, type-check, ownership-check; prints `warning[...]` diagnostics (for example an unreachable `match` arm) to stderr, prints nothing on success; non-exhaustive `match` is an error |
| `emberc emit-rust <file.emb>` | prints generated Rust source to stdout |
| `emberc fmt [--write] <file.emb>...` | formats files with the real parser (`ember-fmt`); `--write` rewrites files in place |
| `emberc test <file.emb>...` | builds a panic-catching harness and runs every zero-argument `test_*` function; prints `test <file>::<name> ... ok` / `... FAILED: <message>`; test files need no `main` |
| `emberc doc <file.emb>...` | prints markdown docs for top-level functions with `///` comments above them |
| `emberc -h` / `--help` / `help` | prints usage to stdout, exit 0 |
| `emberc -V` / `--version` | prints `emberc <version>` to stdout, exit 0 |

Argument rules: `-o <output>` and `--output <output>` are accepted only for
`build` (and rejected with a usage error for other commands); missing option
values, unknown options, multiple inputs, and multiple outputs are usage
errors. With no arguments, `emberc` prints usage to stderr and exits 2. Input
and output paths are positional/option arguments as shown above; imports are
resolved relative to the input file.

If no output is given, the default replaces (or adds) the input's last
extension with the platform executable extension, without the leading dot:
on Windows `foo.emb` becomes `foo.exe`; on Unix the extension is removed, so
`foo.emb` becomes `foo` (and `foo` stays `foo`).

Exit codes:

| Code | Meaning |
| --- | --- |
| 0 | success |
| 1 | source diagnostic, I/O error, backend error, or (for `run`) the child program's exit code (or 1 if it was terminated by a signal / failed to start) |
| 2 | command-line usage error (prints `error: <message>`, a blank line, and usage to stderr) |

For `run`:

- The temporary executable is named
  `ember-run-<pid>-<unix_nanos><EXE_SUFFIX>` in `std::env::temp_dir()`, runs
  with inherited stdio (so program output is `emberc`'s output), and is
  deleted after the process exits.
- A child exiting with code `N` makes `emberc` exit with `N`. A child killed
  without an exit code makes `emberc` exit `1`.
- If spawning the built executable fails, `emberc` reports
  `error: cannot run <exe>: <err>` and exits `1`.

## Generated Rust

Codegen (`ember_codegen::generate`) emits a single self-contained `.rs` file:

1. Crate-level attribute:
   `#![allow(dead_code, unused_variables, unused_mut, unused_parens, unused_imports, unreachable_code, unreachable_patterns)]`.
2. `mod __ember_runtime { ... }` — the text of `ember-runtime/src/lib.rs`,
   lines indented four spaces.
3. Structs and enums with `#[derive(Clone, Debug, PartialEq, PartialOrd)]`;
   each Ember function as `fn ember_<mangled name>(...)`. Imported/qualified
   and monomorphized names are mangled to identifier-safe Rust names.
4. `fn main() { ember_main(); }`.

Type mapping:

| Ember | Generated Rust |
| --- | --- |
| `Int` / `Float` / `Bool` / `String` / `Unit` | `i64` / `f64` / `bool` / `String` / `()` |
| `[T]` / `Array<T>` | `Vec<T>` |
| `struct` / `enum` | Rust `struct` / `enum` with derived traits |
| `fn(A) -> R` | `std::sync::Arc<dyn Fn(A) -> R + Send + Sync>` |
| `Channel<T>` | `__ember_runtime::Channel<T>` |
| `Task<T>` | `__ember_runtime::Task<T>` |

Expression and statement mapping (selected):

| Ember | Generated Rust |
| --- | --- |
| function `name` | `fn ember_<name>(...)` |
| local/param `name` with `LocalId` `id` | `v_<name>_<id>` |
| `let` / `var` | `let` / `let mut` |
| `Int` literal `v` | `{v}i64` |
| `Float` literal `v` | `{v:?}f64` |
| `String` literal `s` | `String::from({s:?})` |
| variable read | copies for `Copy` types; `.clone()` when the typed IR marks a clone-on-read (non-`Copy` reads, captured values) |
| assignment | local, field, or index assignment; `var` enforced by the front end |
| `print(e)` | `__ember_runtime::print(&(<e>));` (or `print_debug` when the type lacks `Display`) |
| `print_debug(e)` | `__ember_runtime::print_debug(&(<e>));` |
| `len(e)` | `__ember_runtime::len(&(<e>));` |
| `push(xs, v)` | `__ember_runtime::push(&mut <xs>, <v>);` |
| user call `f(a, b)` | `ember_<mangled_f>(<a>, <b>)` |
| function reference / closure | `Arc::new(...)` / `Arc::new(move |...| ...)`; captured non-`Copy` locals are cloned |
| `spawn(f, a...)` | evaluates `f`/args outside the move closure, calls `__ember_runtime::spawn(move || ...)` |
| `await(t)` / `await_timeout(t, ms)` / `detach(t)` | `join`, `join_timeout`, `detach`; `Option` results are converted to the generated enum |
| `cancel(t)` / `is_finished(t)` / `is_cancelled()` | `cancel`, `is_finished`, `is_cancelled` |
| `channel()` / `channel_bounded(n)` / `send` / `try_send` / `recv` / `try_recv` / `close` / timeout variants | corresponding `__ember_runtime` helpers |
| `scope_new()` / `scope_attach` / `scope_wait` / `scope_cancel` | `task_scope_*` helpers |
| `std::sync` / `std::task` calls | `std_sync_*` and `std_task_pool_*` runtime functions |
| `x.field` / `xs[i]` read | `(<base>).field` / `(<base>)[<i>]` cloned via `(...).clone()` |
| `match` | moves the scrutinee, emits arms, and appends a `_ => {}` fallback |
| `expr?` | `match` that yields the inner value, or returns `Err(e)`/`None` from the function |
| unary `op e` | `(op(<e>))` |
| non-String binary `a op b` | `((<a>) op (<b>))` |
| String `+` | block building a fresh `String` with `push_str` |
| `if` / `else if` / `else` | Rust `if ... { ... } else if ... { ... } else { ... }` |
| `while` | Rust `while <cond> { ... }` |
| `return e` / bare `return` | `return <e>;` / `return;` |
| non-`Unit` function end | trailing `unreachable!();` after the body |

The runtime is embedded in the generated file, so no Ember runtime library is
needed at run time, and user function names are prefixed with `ember_` so an
Ember function named `main` becomes `ember_main` and does not collide with the
generated Rust `main`.

## Invoking `rustc`

`compile_rust` in `ember-compiler`:

1. Locates `rustc` via `find_rustc`:
   - non-empty `EMBER_RUSTC` environment variable, used as-is (no existence
     check before spawning);
   - else scan `PATH` directories for `rustc.exe` (Windows) or `rustc` (other
     platforms);
   - else `%USERPROFILE%/.cargo/bin/rustc.exe` on Windows, or
     `$HOME/.cargo/bin/rustc` on Unix (the first of `USERPROFILE`/`HOME` that
     is set);
   - if still not found: `Backend` error
     `could not find \`rustc(.exe)\`; install Rust or set EMBER_RUSTC to the rustc executable`.
2. Writes the generated source to
   `<temp_dir>/ember-<pid>-<unix_nanos>.rs` (an I/O failure becomes
   `Io("cannot write temporary file <path>: ...")`).
3. Runs:
   ```text
   rustc --edition 2021 --crate-name ember_program -O -o <output> <tmp.rs>
   ```
   capturing stdout/stderr.
4. Deletes the temporary `.rs` file whether `rustc` succeeded or failed.
5. Non-zero `rustc` exit becomes `EmberError::Backend(stderr)`; the CLI prints
   `error: Rust backend failed:` followed by the trimmed stderr. Spawn failure
   becomes `Io("failed to run rustc (<path>): ...")`. The generated source is
   still available for inspection with `emberc emit-rust`.

Generated programs are optimized (`-O`) and standalone.

## Testing

| Location | Count | Covers |
| --- | --- | --- |
| `crates/ember-lexer/src/lib.rs` | 12 | tokens, spans/line-column, comments, strings/escapes, numbers, errors |
| `crates/ember-parser/src/lib.rs` | 14 | functions, precedence, statements, newlines/`;`, trailing commas, generics, closures, match, imports, errors |
| `crates/ember-typeck/src/lib.rs` | 44 | inference, composites, generics/traits/operators, closures, concurrency types, `main`, return paths, diagnostics |
| `crates/ember-ownership/src/lib.rs` | 21 | moves, borrows, branches, loops, reassignment, composites, closures, tasks/channels |
| `crates/ember-codegen/src/lib.rs` | 8 | generated shape, examples, composites, closures, generics/operators, concurrency, print borrow, concat |
| `crates/ember-runtime/src/lib.rs` | 8 | print/length/push, task lifecycle, bounded channels, scopes, sync primitives, thread pool, concurrency stress |
| `crates/ember-compiler/tests/e2e.rs` | 19 | real builds/runs of examples, composites/closures/generics, concurrency and phase-3 concurrency, concurrency stress, task diagnostics, new literals/indexing/formatting/hashmap, collections array helpers, non-exhaustive match error, multi-file imports, import errors, move diagnostics, colored diagnostics, output naming, exit codes |

The end-to-end tests invoke the built `emberc` binary (and the driver
library), which in turn invokes the real `rustc`, so they need a working Rust
toolchain and take a few seconds. There is no top-level `tests/` directory.

Run everything with:

```console
$ cargo test --workspace
```

With rustup installed outside `PATH`, either add `%USERPROFILE%\.cargo\bin`
to `PATH` or invoke `cargo` by full path; `emberc` finds `rustc` in
`~/.cargo/bin` on its own.

## Current constraints

- `emberc build` and `emberc run` cache compiled executables by fingerprint:
  the generated Rust, compiler version, and `rustc` binary (path, size, mtime).
  The front end still runs on every call, but when the fingerprint matches a
  cached executable, `rustc` is skipped and the cached binary is reused. The
  cache lives in `EMBER_CACHE_DIR` if set, otherwise
  `%LOCALAPPDATA%\\emberc\\cache` on Windows or `$XDG_CACHE_HOME/emberc` /
  `~/.cache/emberc` elsewhere. The library `build_file` and `emberc test` do
  not use the cache. (`forge build` also has its own fingerprint cache in front
  of `emberc`.)
- Imports are resolved relative to the importing file; the only built-in
  modules are the embedded `std::*` sources (see [`STDLIB.md`](STDLIB.md)).
  There is no package manager, include path configuration, or visibility
  system.
- Each canonical file is loaded once under the first alias that reaches it;
  importing it again under another alias points references at the first
  prefix. Import cycles are rejected.
- Diagnostics carry one span each; the CLI adds one source line and caret,
  not full multi-span labels or secondary notes. Usage errors are never
  colored.
- The generated Rust is not intended as a stable API or for hand editing.
- `emberc build` does not create parent directories for the output path; a bad
  path surfaces as a `rustc`/I/O error.
- Temporary file names use process id and system time in nanoseconds;
  concurrent invocations in one process could collide in principle.
- Structs/enums with function-typed fields fail Rust's derives in the backend;
  trait bounds are checked at generic call sites and each generic call
  monomorphizes the body with its concrete types; generic impls/methods are
  unsupported. Explicit generic call arguments (`id::<Int>(x)`) and the `?`
  operator are supported. Placeholder validation
  covers unused generic struct and enum declarations; unused generic function
  bodies are not type-checked. See
  [`LANGUAGE.md`](LANGUAGE.md) and [`TYPE_SYSTEM.md`](TYPE_SYSTEM.md).
