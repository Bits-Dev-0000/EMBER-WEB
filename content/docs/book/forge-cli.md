---
title: "Appendix F: forge CLI"
description: "Every Forge command, compiler discovery, test and doc through emberc, and exit behavior."
---

Forge is the Ember toolchain. This appendix lists all commands and how they behave.

## Command reference

| Command | What it does |
| --- | --- |
| `forge new <name>` | Create `<name>/Forge.toml` and `<name>/src/main.emb` with a starter that prints `Hello from <name>!`. Fails if the directory exists or the name is invalid. |
| `forge init` | Same layout in the current directory using the directory name as the package name. Fails if `Forge.toml` exists. |
| `forge check` | Validate `Forge.toml`, verify the `build.entry` file exists, and run `emberc check` on it. |
| `forge clean` | Remove `target/` in the current directory if present. |
| `forge build` | Compile `build.entry` with `emberc build <entry> -o <exe>` into `target/<optimization>/<name>` (`.exe` on Windows). |
| `forge run` | Build, then run the produced executable with the project directory as its working directory. Exits non-zero if the program does. |
| `forge test` | Run every zero-argument `fn test_*()` in `tests/**/*.emb` with `emberc test` (real parser, type checker, and code generator). Test files need no `main` and can use the full language. |
| `forge fmt` | Parse and rewrite every `.emb` file (skipping `target/`, `.git/`, dot-directories) with `emberc fmt --write` (real Ember parser; keeps comments). |
| `forge doc` | Generate `target/doc/index.md` from `///` doc comments on top-level functions, using `emberc doc` (real parser). |
| `forge add <package>` | Add a dependency (`<name>` or `<name>@<requirement>`), update `Forge.toml`, and install. A bare name uses `^<latest>`. |
| `forge remove <package>` | Remove a dependency from `Forge.toml` and re-resolve. |
| `forge install` | Install from `forge.lock` when it still satisfies `Forge.toml`; otherwise resolve and write the lockfile. |
| `forge update` | Re-resolve from scratch within manifest constraints and rewrite `forge.lock`. |
| `forge search <query>` | Search registry names and descriptions. |
| `forge info <package>` | Show description, versions, checksums, and dependencies. |
| `forge tree` | Print the dependency tree from the lockfile or a fresh resolution. |
| `forge registry sync` | Set the registry: HTTP URLs (the default hosted registry) use system `curl`; git URLs and local paths are cloned or updated with Git. |
| `forge cache path` | Print the package cache path. |
| `forge cache clean` | Clear the package cache. |

## Compiler discovery

`forge check`, `forge build`, `forge run`, `forge fmt`, `forge test`, and `forge doc` invoke `emberc`, found in this order:

1. `EMBERC` environment variable.
2. `PATH`.
3. The directory next to the `forge` executable.
4. `EMBER/target/release/emberc` or `EMBER/target/debug/emberc` in an ancestor directory of the current directory or of the `forge` executable.

Compiler diagnostics pass through unchanged.

## Real compiler for every command

`forge-build` has no built-in Ember lexer, parser, or evaluator. Every command that reads Ember source uses `emberc`:

- `forge check`, `forge build`, and `forge run` call `emberc check`, `emberc build`, and the built binary. They need `emberc` and `rustc`.
- `forge fmt` calls `emberc fmt --write` for all `.emb` files in one call. Files that do not parse get a warning and stay unchanged. It needs no `rustc`.
- `forge test` calls `emberc test <files...>` from the project directory. Each test file is checked and compiled into a small harness whose `main` runs each zero-argument `test_*` function inside a panic catcher. `assert(cond)` or `assert(cond, message)` panics on failure. It prints `test <file>::<name> ... ok` or `... FAILED: <message>`, then a summary. Exit is non-zero if any test fails, and it prints `no tests found` when there are none. It needs `emberc` and `rustc`.
- `forge doc` calls `emberc doc <files...>` from the project directory. `emberc` parses each module with the real parser and prints a markdown section with signatures and `///` comments; `forge` adds the project header and writes `target/doc/index.md`. It needs no `rustc`.

## Global directory

Forge stores its global data in `~/.forge` (`%USERPROFILE%\.forge` on Windows), overridden by `FORGE_HOME`. The package cache lives under `<forge_home>/pkg/cache/<hex>`.

## Pros

- One command set covers creation, builds, tests, formatting, docs, and packages.
- Compiler discovery works for side-by-side source checkouts and installed binaries.
- `forge fmt` and `forge doc` use `emberc` and need no `rustc`.
- `forge test` uses the real compiler, so tests cover the full language.

## Cons

- `forge test` needs `rustc` and compiles each test file, so it is slower than an interpreter.
- `forge registry sync` requires `curl` for HTTP registries (the default) and Git for git/local registry directories.

## Consistency implications

Because `forge fmt` calls `emberc fmt`, it formats the same Ember files that `emberc check` accepts. Because `forge build` passes paths to `emberc`, `target/` mirrors `optimization` in the manifest. Because `forge run` uses the project directory as the working directory, relative file access (through the program) is relative to the project root.

## Effects

Use `forge check` and `forge build` for real Ember code. Write `test_*` functions in `tests/` and run `forge test`. Use `forge fmt` on any Ember project. See the [CLI reference](/docs/forge/cli) for command details.
