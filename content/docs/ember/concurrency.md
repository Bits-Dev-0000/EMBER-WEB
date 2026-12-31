---
title: "Concurrency"
description: "Tasks, spawn and await, typed channels, thread-safety requirements, and limits."
---

Ember provides **thread-backed tasks** and **typed message channels**, built on
the Rust standard library (`std::thread` and `std::sync::mpsc`). There are no
external crates and no runtime library to link: the small runtime is embedded in
every generated program. This document describes the implemented behavior.

Implementation: `crates/ember-runtime/src/lib.rs` (runtime), type checking in
`crates/ember-typeck/src/lib.rs`, ownership in `crates/ember-ownership/src/lib.rs`,
and code generation in `crates/ember-codegen/src/lib.rs`.

## Tasks: `spawn` and `await`

```ember
fn work(n: Int) -> Int {
    return n * 2
}

fn main() {
    let t = spawn(work, 21)
    print(await(t))      // 42
}
```

- `spawn(f, args...)` calls `f(args...)` on a new native thread. `f` must be a
  function or function value with the matching parameter types; the result has
  type `Task<R>` where `R` is `f`'s return type. `spawn` requires at least one
  argument (`\`spawn\` expects at least 1 argument, found 0`).
- Arguments are checked against the function's parameters; the argument count
  must match (`function passed to \`spawn\` expects N argument(s), found M`),
  and mismatches report `mismatched types in argument i of \`spawn\`: expected
  \`T\`, found \`U\``. A non-function first argument reports `\`spawn\` expects a
  function as its first argument, found \`Int\``.
- `await(task)` consumes a `Task<T>` and returns its `T` after the spawned
  thread finishes. `\`await\` expects a \`Task\`, found \`Int\`` is reported for
  other argument types.
- `Task<T>` is **not `Copy`**: passing a task to `await` or another function
  moves it. Ownership reports a second use as `use of moved value`. The
  runtime additionally guards against double-await (`task already awaited`) and
  surfaces a panic from the spawned thread (`spawned task panicked`); a panic in
  a spawned thread does not poison the parent until `await`.
- A spawned thread runs detached from the parent stack; if `main` returns while
  a task is still running, the process exits and the task's work is not
  awaited. The handle must be awaited to observe the result or wait for
  completion.

`spawn` accepts any function value, including closures:

```ember
fn main() {
    let base = 10
    let t = spawn(|x: Int| -> Int {
        return x + base
    }, 5)
    print(await(t))      // 15
}
```

Because the closure runs on another thread, generated code requires the
spawned callable to be `Send + 'static` (the `Fn` type is
`Arc<dyn Fn(...) -> ... + Send + Sync>`), and all Ember value types moved into
it are owned values. Captured non-`Copy` values are cloned at closure creation,
so the task owns its snapshot.

## Channels: `channel`, `send`, `recv`, and `close`

```ember
fn main() {
    let ch = channel()
    let t = spawn(|| -> Int {
        send(ch, 7)
        return 0
    })
    let _ = await(t)
    let got = recv(ch)
    print(got)           // 7
}
```

- `channel()` takes no arguments (`\`channel\` expects 0 arguments, found 1`)
  and returns a fresh `Channel<T>`; its element type is inferred from later
  `send` and `recv` uses (a fresh inference variable when unconstrained).
- `send(ch, value)` requires `Channel<T>` as its first argument
  (`\`send\` expects a \`Channel\` as its first argument, found \`Int\``) and a
  value of the channel's element type (`mismatched types in \`send\`: expected
  \`String\`, found \`Int\``). It returns `Unit`.
- `recv(ch)` requires a `Channel<T>` (`\`recv\` expects a \`Channel\`, found
  \`Int\``) and returns a `T`, blocking until a value is available.
- `close(ch)` requires a `Channel<T>` and returns `Unit`. It marks the channel
  closed: the next `send` panics with `channel closed`; `recv` returns values
  that are already queued, then panics with `channel closed` when none are
  left. `close` borrows the channel handle, so the handle stays usable.
- `Channel<T>` is **`Copy`** (a shared handle): `send` and `recv` borrow the
  handle, and cloning/copying the handle shares the same underlying channel.
  Equality compares handle identity (`Arc::ptr_eq` on both ends); debug output
  is `Channel`.
- Under the hood each channel is a `std::sync::mpsc` sender/receiver pair
  wrapped in `Arc<Mutex<...>>`. The channel is unbounded (sends do not block on
  a full buffer) and messages are received in FIFO order. Multiple threads may
  send to the same channel; receives are serialized by the receiver lock.
- `send` on a closed channel panics with `channel closed`; `recv` panics with
  `channel closed` if the channel is closed and empty. `recv` blocks
  indefinitely if the channel is open and no message is ever sent. There is no
  non-blocking receive, timeout, or `select`.

The same channel can be used from the main thread and multiple tasks:

```ember
fn main() {
    let ch = channel()
    send(ch, "hello")
    print(recv(ch))      // hello
}
```

Since a channel is `Copy` and borrows its handle, sending a channel into a task
does not consume the caller's handle:

```ember
fn main() {
    let ch = channel()
    let t = spawn(|| -> Int {
        send(ch, 41)
        return 1
    })
    let _ = await(t)
    send(ch, 1)
    print(recv(ch))      // 41
    print(recv(ch))      // 1
}
```

## Types and ownership summary

| Construct | Types | Ownership behavior |
| --- | --- | --- |
| `spawn(f, args...)` | `fn(args...) -> R` → `Task<R>` | all arguments Move; `f` handle and args are consumed into the task |
| `await(t)` | `Task<T>` → `T` | argument Move; task cannot be used again |
| `channel()` | `() -> Channel<T>` | fresh handle; `Copy` |
| `send(ch, x)` | `Channel<T>, T -> Unit` | channel Borrow, value Move |
| `recv(ch)` | `Channel<T> -> T` | channel Borrow |
| `close(ch)` | `Channel<T> -> Unit` | channel Borrow |

`Task<T>` is non-`Copy`; `Channel<T>` and function values are `Copy`. The
runtime's `Task` type has debug output `Task`, always-false equality, no
ordering, and a `Clone` implementation that panics with `Task values cannot be
cloned`. Structure/enum types containing `Task` fields can therefore derive
Rust's `Debug`/`PartialEq`/`PartialOrd`, but cloning such a value at run time
(for example capturing it in a closure or moving it through a clone boundary)
will panic. Structs/enums containing function fields do not compile in the
Rust backend because `Arc<dyn Fn>` lacks those derives.

## Thread-safety requirements

Generated Rust requires spawned closures and values to be `Send` and `'static`.
All Ember scalar, string, collection, struct, enum, channel, task-handle, and
function types are owned values with no borrowed references, so they satisfy
`'static`. Function values require `Send + Sync`; channels are `Send` when
their element type is `Send`. The compiler does not have a separate trait bound
for thread safety — a spawned closure that captures only Ember values is
accepted by the front end, and Rust's own trait errors surface as a backend
error if a generated type fails `Send`/`Sync` (for example a known-broken
function-typed field derive).

## Relationship to the rest of the language

- Blocks are statements, so `spawn` and `recv` are used as expressions whose
  results are bound or printed; there is no `async`/`await` syntax beyond the
  `await(task)` builtin call.
- `match` can inspect results received from channels like any other value.
- Closures passed to `spawn` clone captured non-`Copy` values, so mutations to
  outer locals after spawning are not visible to the task; tasks communicate
  through messages on channels rather than shared mutable state.
- There are no globals, atomics, mutexes, condition variables, or actor
  primitives exposed to Ember code.

## Known limits

- Task result type is single-valued; no `join_all`/timeouts/cancellation
  beyond awaiting handles.
- Channels are unbounded and blocking; no bounded channels, non-blocking
  `try_recv`, or `select`. After `close`, sending/receiving on a closed channel
  panics rather than returning a status.
- `spawn` uses the OS thread per task; there is no thread pool or structured
  concurrency scope. A program may return from `main` without awaiting pending
  tasks, which then do not run to completion before process exit.
- Panics in child tasks propagate as a panic message only when awaited
  (`spawned task panicked`).
- `Task` has no useful equality/ordering/clone semantics; its `Clone` panics
  and `PartialEq` is always false.
- There is no static data-race analysis beyond Rust's `Send`/`Sync` checks in
  the generated program and no shared-memory synchronization primitives in the
  language.
