---
title: "13. Runtime and Performance"
description: "The embedded runtime, native threads, clones, and the cost model of the current compiler."
---

Ember compiles to a native executable with no external runtime library. Understanding the cost model helps you write programs that behave predictably.

## How it works

- `emberc` lowers checked Ember to a single Rust source file and invokes `rustc --edition 2021 --crate-name ember_program -O`.
- The Ember runtime is **embedded in the generated file**. No Ember runtime library or external crate is needed at run time.
- Every compilation runs `rustc` from scratch. There is no incremental compilation and no cache; repeated builds recompile the generated Rust.
- `rustc` is located through `EMBER_RUSTC`, then `PATH`, then `~/.cargo/bin`.

### Generated code costs

- **Strings** are owned Rust strings. Concatenation (`+`) allocates a new string; repeated concatenation in a loop copies each time.
- **Arrays** are dynamic and owned. `push` may reallocate.
- **Moves** avoid hidden cloning at the language level. Passing a `String` or array by value moves it, so there is no reference-count churn unless a closure or `match` clones.
- **`match` clones the scrutinee**, so matching on an enum that contains a `String` or array has a visible copy cost.
- **Closures** clone non-`Copy` captures when read in generated code.
- **Generic code** is monomorphized, so each concrete type instantiation creates another compiled copy.
- **Tasks** run on OS threads, one per `spawn`; there is no thread pool.

## Pros

- Native executables with no runtime dependency.
- `-O` optimization in the backend gives decent speed for numeric loops and recursive functions.
- Moves keep the generated code straightforward.
- No garbage collector means no GC pauses.

## Cons

- Every build pays the full `rustc` compile time.
- One OS thread per task makes large fan-out expensive.
- Strings and arrays have no in-place mutation helpers beyond `push` and indexing; algorithms reuse copies.
- The generated Rust is not a stable API and changes between compiler versions.

## Consistency implications

Because `match` clones, inspecting a large enum and then consuming it pays twice. Because closures clone non-`Copy` captures, closures over big strings or arrays copy them. Because `spawn` starts a thread per call, concurrency should use a bounded number of tasks and channels for work distribution.

## Effects

Prefer loops with `Int` counters and reuse buffers where possible. Avoid repeated string `+` in hot loops when a small number of pieces can be collected into an array. Use a few long-lived worker tasks with channels instead of spawning per item. For iteration speed, run `emberc check` while editing and compile only when you need to run.
