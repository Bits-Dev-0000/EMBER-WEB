---
title: "1.3 Your First Forge Project"
description: "Create a Forge project, inspect its manifest, and run it from source to binary."
---

Forge is the official CLI for Ember. This chapter creates a project and builds it.

## How it works

Create a new project:

```console
$ forge new hello-ember
$ cd hello-ember
$ forge run
Hello from hello-ember!
```

`forge new hello-ember` creates two files:

- `Forge.toml` — the manifest. Note the capital **F** in `Forge.toml`.
- `src/main.emb` — a starter program that prints `Hello from hello-ember!`.

`forge run` builds the project with `emberc` and then runs the produced executable with the project directory as its working directory. `forge build` writes the binary to `target/<optimization>/<name>` (`.exe` on Windows). With the default manifest, optimization is `development`, so the output is `target/development/hello-ember`.

### The starter manifest

```toml
[package]
name = "hello-ember"
version = "0.1.0"
edition = "2026"
description = "A new Forge project"

[build]
entry = "src/main.emb"
target = "native"
optimization = "development"
```

### The starter program

```ember
fn main() {
    print("Hello from hello-ember!")
}
```

### Other useful commands

```console
$ forge check      # validate the manifest and run emberc check on the entry file
$ forge build      # compile to target/development/hello-ember
$ forge clean      # remove target/
```

## How Forge finds the compiler

Forge resolves `emberc` in this order:

1. The `EMBERC` environment variable.
2. `PATH`.
3. The directory next to the `forge` executable.
4. `EMBER/target/release/emberc` or `EMBER/target/debug/emberc` in an ancestor directory.

Compiler diagnostics are passed through unchanged.

## Pros

- One command creates a valid project with a manifest, an entry file, and a build directory convention.
- `forge run` uses the real compiler, so you get real Ember diagnostics.
- Source files stay plain `.emb` files; the manifest is small and readable.

## Cons

- `forge new` fails if the target directory exists, and `forge init` fails if `Forge.toml` already exists.
- Package names must start with a lowercase ASCII letter and may only contain lowercase letters, digits, `-`, and `_`.
- `forge check`, `forge build`, `forge run`, `forge fmt`, `forge test`, and `forge doc` all call `emberc`. Test files use real Ember code and need no `main`.

## Consistency implications

The manifest's `build.entry` decides which file `forge check`, `forge build`, and `forge run` compile. The package name decides the output binary name and the `Hello from <name>!` message in the starter program. Because Forge passes `emberc`'s diagnostics through, errors you see from `forge build` are the same errors `emberc` would print directly.

## Effects

From here on, every project has a `Forge.toml` and a `src/main.emb`. You can add packages with `forge add`, install them with `forge install`, and inspect the tree with `forge tree`. The [Forge overview](/docs/forge/overview) and [CLI reference](/docs/forge/cli) list every command.
