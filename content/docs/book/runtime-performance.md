---
title: "14. Runtime and Performance"
description: "The embedded runtime, native threads, clones, and the cost model of the current compiler."
---

Ember compiles to a native executable with no external runtime library. Understanding the cost model helps you write programs that behave predictably.

## How it works

- `emberc` lowers checked Ember to a single Rust source file and invokes `rustc --edition 2021 --crate-name ember_program -O`.
- The Ember runtime is **embedded in the generated file**. No Ember runtime library or external crate is needed at run time.
- `emberc build` and `emberc run` cache compiled executables by a fingerprint of the generated Rust, compiler version, and `rustc` binary. When the fingerprint matches, `rustc` is skipped. The front end still runs each time. `forge build` adds its own fingerprint cache in front of `emberc`.
- `rustc` is located through `EMBER_RUSTC`, then `PATH`, then `~/.cargo/bin`.

### Generated code costs

- **Strings** are owned Rust strings. Concatenation (`+`) allocates a new string; repeated concatenation in a loop copies each time.
- **Arrays** are dynamic and owned. `push` may reallocate.
- **Moves** avoid hidden cloning at the language level. Passing a `String` or array by value moves it, so there is no reference-count churn unless a closure or `match` clones.
- **`match` moves the scrutinee**, so matching on a non-`Copy` value consumes it; clone it first if you need it afterwards.
- **Closures** clone non-`Copy` captures when read in generated code.
- **Generic code** is monomorphized, so each concrete type instantiation creates another compiled copy.
- **Tasks** run on OS threads, one per `spawn`. Use the `std::task` thread pool for many small jobs; each `spawn` still creates one OS thread.

## Pros

- Native executables with no runtime dependency.
- `-O` optimization in the backend gives decent speed for numeric loops and recursive functions.
- Moves keep the generated code straightforward.
- No garbage collector means no GC pauses.

## Cons

- A changed source still pays the full `rustc` compile time.
- One OS thread per `spawn` makes large fan-out expensive; the `std::task` pool reuses a fixed number of workers for zero-argument jobs.
- Strings have no in-place append except the `std::string` buffer (`buffer_new`, `buffer_push`); plain `+` copies each time. Arrays have no in-place mutation helpers beyond `push` and indexing; `std::collections` `vec_*` helpers return copies.
- The generated Rust is not a stable API and changes between compiler versions.

## Consistency implications

Because `match` clones, inspecting a large enum and then consuming it pays twice. Because closures clone non-`Copy` captures, closures over big strings or arrays copy them. Because `spawn` starts a thread per call, use the `std::task` thread pool for many small jobs and a bounded number of tasks and channels for work distribution.

## Effects

Prefer loops with `Int` counters and reuse buffers where possible. Avoid repeated string `+` in hot loops: use a `std::string` buffer (`buffer_new`/`buffer_push`) or collect pieces into an array. Use a few long-lived worker tasks with channels, or a `std::task` thread pool, instead of spawning per item. For iteration speed, run `emberc check` while editing and compile only when you need to run.
