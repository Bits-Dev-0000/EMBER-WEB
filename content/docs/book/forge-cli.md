---
title: "Appendix F: forge CLI"
description: "Every Forge command, built-in evaluator differences, and exit behavior."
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
| `forge test` | Run every `fn test_*()` in `tests/**/*.emb` with Forge's built-in evaluator. |
| `forge fmt` | Parse and rewrite every `.emb` file (skipping `target/`, `.git/`, dot-directories) in canonical subset format. |
| `forge doc` | Generate `target/doc/index.md` from `///` doc comments on functions in project sources. |
| `forge add <package>` | Add a dependency (`<name>` or `<name>@<requirement>`), update `Forge.toml`, and install. A bare name uses `^<latest>`. |
| `forge remove <package>` | Remove a dependency from `Forge.toml` and re-resolve. |
| `forge install` | Install from `forge.lock` when it still satisfies `Forge.toml`; otherwise resolve and write the lockfile. |
| `forge update` | Re-resolve from scratch within manifest constraints and rewrite `forge.lock`. |
| `forge search <query>` | Search registry names and descriptions. |
| `forge info <package>` | Show description, versions, checksums, and dependencies. |
| `forge tree` | Print the dependency tree from the lockfile or a fresh resolution. |
| `forge registry sync` | Clone or update the registry index with Git. |
| `forge cache path` | Print the package cache path. |
| `forge cache clean` | Clear the package cache. |

## Compiler discovery

`forge check`, `forge build`, and `forge run` invoke `emberc`, found in this order:

1. `EMBERC` environment variable.
2. `PATH`.
3. The directory next to the `forge` executable.
4. `EMBER/target/release/emberc` or `EMBER/target/debug/emberc` in an ancestor directory of the current directory or of the `forge` executable.

Compiler diagnostics pass through unchanged.

## Built-in evaluator

`forge test`, `forge fmt`, and `forge doc` use a small self-contained Ember subset implementation in `forge-build`, not `emberc`. It has dynamic value types and supports top-level `fn`, `let`, assignment, `if`/`else`, `while`, and `return`. Builtins in the evaluator: `print`, `assert(cond[, message])`, `len(string)`, and `str(value)`. Evaluation is capped at **2,000,000 steps**.

- `forge test` parses `tests/**/*.emb` directly; Ember imports are not processed. It collects zero-argument `test_*` functions, prints `test <file>::<name> ... ok` or `... FAILED`, then a summary. Exit is non-zero if any test fails, and it prints `no tests found` when there are none.
- `forge fmt` rewrites `.emb` files using the subset parser.
- `forge doc` collects `///` comments attached to functions and writes `target/doc/index.md`.

## Global directory

Forge stores its global data in `~/.forge` (`%USERPROFILE%\.forge` on Windows), overridden by `FORGE_HOME`. The package cache lives under `<forge_home>/pkg/cache/<hex>`.

## Pros

- One command set covers creation, builds, tests, formatting, docs, and packages.
- Compiler discovery works for side-by-side source checkouts and installed binaries.
- The evaluator gives tests and formatting without needing `rustc`.

## Cons

- `forge test`, `forge fmt`, and `forge doc` understand only the evaluator subset, not full Ember.
- `forge test` cannot import project files.
- `forge registry sync` requires Git.

## Consistency implications

Because `forge fmt` uses the subset parser, files outside the subset may fail or be rejected. Because `forge build` passes paths to `emberc`, `target/` mirrors `optimization` in the manifest. Because `forge run` uses the project directory as the working directory, relative file access (through the program) is relative to the project root.

## Effects

Use `forge check` and `forge build` for real Ember code. Keep test files small and import-free. Run `forge fmt` on projects that stay within the subset. See the [CLI reference](/docs/forge/cli) for command details.
