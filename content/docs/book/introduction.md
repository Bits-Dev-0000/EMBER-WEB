---
title: "Introduction"
description: "The problem Ember solves, its design priorities, and the shape of the toolchain."
---

Ember is a small compiled language with a Rust-flavoured surface, a static type checker, an ownership checker, and a Rust backend. It is designed for programs where you want clear value semantics and explicit concurrency without the full surface area of a systems language.

## The problem Ember solves

Most small languages either hide costs behind a garbage collector or give you a very large feature set. Ember takes a narrower route:

- Values behave like independent copies, but large values are not silently copied. Strings, arrays, structs, enums, tasks, and channels are **not `Copy`**. Consuming one moves it.
- Local variable types are inferred, but every function parameter and return type is written down.
- Concurrency is explicit: `spawn`, `await`, and typed channels. There is no hidden async runtime.
- The compiler is small and predictable: lex, parse, import, typecheck, ownership check, then generate Rust and invoke `rustc`.

## Design priorities

1. **One clear ownership rule.** A move of a non-`Copy` value is an error if the value can be used again later. Borrows are inferred for reads; there is no borrow or lifetime syntax in source code.
2. **Thread-safety by ownership.** A spawned task must not capture non-`Copy` locals that are still usable by the parent. Channels move values between tasks.
3. **A compact surface.** No macros, no attributes, no `unsafe`, no trait objects. Generic methods and generic `impl` blocks are supported. `Option<T>` and `Result<T, E>` are built-in enums, and the `?` operator propagates `Err`/`None`.
4. **A single toolchain.** Forge handles project creation, builds, runs, tests, formatting, docs, and packages.

## The shape of the toolchain

```console
$ forge new hello-ember
$ cd hello-ember
$ forge run
Hello from hello-ember!
```

`forge` uses `emberc` for checks, builds, and runs. `emberc` compiles a `.emb` file to Rust and then calls `rustc` to produce a native executable. The generated Rust is an implementation detail and is not a stable API.

```ember
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn main() {
    print(greet("Developer"))
}
```

## Pros

- The ownership model is easier to state than a full borrow-checker language because borrows only exist as an inferred reading mode.
- Compilation has few moving parts. Diagnostics always name a phase and a source position.
- The toolchain is one binary plus the compiler, with no external crates at runtime.

## Cons

- The language surface is intentionally incomplete. The standard library is eleven embedded `std::` modules (files, I/O, array-based collections, strings, networking, time, processes, environment, shared `Int`/`Bool` state and sync primitives, thread pools and task groups, errors); error propagation uses `?` on `Result`/`Option`, and tuples are supported. Missing `match` arms are compile errors; unreachable arms are warnings.
- Trait bounds are checked at generic call sites and trait impls are validated; generic calls are monomorphized so trait method calls work for concrete types. Generic impls and generic methods are supported. Unused generic function bodies are not checked until called.
- Generated Rust is not stable across compiler versions.

## Consistency implications

Because non-`Copy` values move, every API that returns a String, array, struct, or enum makes the caller responsible for that value. Because there are no hidden references, `print` and `len` borrow their arguments rather than consuming them. Because concurrency uses moves, sharing data requires a channel rather than a shared reference.

## Effects

You can learn the whole language in a day and still hit real limits on the next program. The toolchain works offline and needs only `rustc` at run time. Teams get predictable builds and clear ownership errors, at the cost of writing more loops and helpers by hand.
