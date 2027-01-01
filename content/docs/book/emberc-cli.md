---
title: "Appendix E: emberc CLI"
description: "Commands, flags, output paths, environment variables, and rustc discovery."
---

`emberc` is the Ember compiler. This appendix lists its command-line interface.

## Commands

| Command | What it does |
| --- | --- |
| `emberc build <file.emb> [-o <out>]` | Compile the file to a native executable. `-o` / `--output` sets the output path. |
| `emberc run <file.emb>` | Compile to a temporary executable, run it, and return the child's exit code. |
| `emberc check <file.emb>` | Run the front end (lex, parse, import, type, ownership) without code generation. |
| `emberc emit-rust <file.emb>` | Print the generated Rust source instead of compiling it. |
| `emberc fmt [--write] <file.emb>...` | Format files with the real parser and formatter. `--write` / `-w` rewrites files in place; files that do not parse are skipped with a warning. Needs no `rustc`. |
| `emberc test <file.emb>...` | Build a panic-catching test harness and run every zero-argument `test_*` function. Prints `test <file>::<name> ... ok` or `... FAILED: <message>`. Test files need no `main`. Needs `rustc`. |
| `emberc doc <file.emb>...` | Print markdown docs for top-level functions using `///` comments directly above each `fn`. Needs no `rustc`. |
| `emberc -h`, `--help`, `help` | Show usage. |
| `emberc -V`, `--version` | Print `emberc <version>` (for example `emberc 0.1.0`). |

## Output paths

- Without `-o`, `emberc build hello.emb` writes `hello.exe` on Windows and strips the extension on Unix (producing `hello`).
- With `-o path` (or `--output path`), the executable is written to that path.
- `emberc build` does **not** create missing parent directories for the output path. Create them first.
- `emberc run` returns the child program's exit code.

## Exit codes

- `0` success.
- `1` user or program error (compilation error, failed check, or the child program's non-zero exit for `run`).
- `2` usage error (missing arguments, unknown command or flag).

## Environment variables

| Variable | Effect |
| --- | --- |
| `EMBER_RUSTC` | Full path to the `rustc` executable. Takes priority over all other discovery. |
| `EMBER_CACHE_DIR` | Directory for cached compiled executables. |
| `EMBER_COLOR` | Force or disable ANSI colour in diagnostics. |
| `NO_COLOR` | Disable ANSI colour (standard convention). |

## Finding rustc

`emberc` looks for `rustc` in this order:

1. `EMBER_RUSTC`, if set.
2. `PATH`.
3. `~/.cargo/bin`.

If none works, compilation fails with a backend error. Rust 1.85 or newer is required.

## How compilation works

1. Resolve imports relative to the `.emb` file.
2. Run lexer, parser, import loader, type checker, ownership checker.
3. Lower to one Rust source file with an embedded runtime.
4. Run `rustc --edition 2021 --crate-name ember_program -O` on the generated source.

`build` and `run` are incremental: compiled executables are cached by a fingerprint of the generated Rust, compiler version, and `rustc` binary. When the fingerprint matches, `rustc` is skipped and the cached binary is reused. The cache lives in `EMBER_CACHE_DIR` if set, otherwise `%LOCALAPPDATA%\emberc\cache` on Windows or `$XDG_CACHE_HOME/emberc` / `~/.cache/emberc` elsewhere. The front end still runs on every call.

## Examples

```console
$ emberc --version
emberc 0.1.0
$ emberc check src/main.emb
$ emberc build src/main.emb -o bin/app
$ emberc run src/main.emb
```

## Pros

- Useful subcommands with consistent flags and simple exit codes.
- Cached builds skip `rustc` when nothing changed.
- `check`, `emit-rust`, `fmt`, and `doc` expose the front end without needing `rustc`.
- `EMBER_RUSTC` makes non-standard Rust installations easy to support.

## Cons

- No watch mode, no front-end cache, no emit for other targets.
- `build` cannot create output directories.
- `run` mixes compiler errors and child exit codes into one exit code.

## Consistency implications

Because `run` returns the child exit code, scripts should check stderr to tell a compile failure from a program failure. Because output defaults derive from the input filename, renaming the source changes the binary name. Because `rustc` is invoked with `-O` unconditionally, there is no debug build flag in `emberc` itself.

## Effects

Use `emberc check` in tight edit loops and `emberc build` for release binaries. Set `EMBER_RUSTC` when Rust lives outside `PATH` and `~/.cargo/bin`. For project builds with target directories and manifests, use `forge` instead.
