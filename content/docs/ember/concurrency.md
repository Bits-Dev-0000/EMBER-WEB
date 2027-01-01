---
title: "Concurrency"
description: "Tasks, cancellation, timeouts, channels, structured scopes, thread pools, sync primitives, and limits."
---

Ember provides **thread-backed tasks**, **typed channels** (unbounded and
bounded), **structured-concurrency scopes**, a **thread pool**, and
**synchronization primitives**. Everything is built on the Rust standard
library (`std::thread`, `std::sync`, `std::sync::mpsc` replacement primitives).
There are no external crates and no runtime library to link: the small runtime
is embedded in every generated program. This document describes the implemented
behavior.

Implementation: `crates/ember-runtime/src/lib.rs` (runtime), type checking in
`crates/ember-typeck/src/lib.rs`, ownership in `crates/ember-ownership/src/lib.rs`,
and code generation in `crates/ember-codegen/src/lib.rs`. The thread pool and
extra sync wrappers are in the embedded `std::task` and `std::sync` modules
(`crates/ember-compiler/src/std_lib.rs`).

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
- `Task<T>` is **not `Copy`**: passing a task to `await`, `await_timeout`,
  `detach`, or another function moves it. Ownership reports a second use as
  `use of moved value`. The runtime guards against double-await (`task already
  awaited`) and surfaces a panic from the spawned thread (`spawned task
  panicked`); a panic in a spawned thread does not reach the parent until the
  task is awaited (or its scope is waited).
- If `main` returns while a task is still running, the process exits and the
  task's work is not awaited. Use `await`, `await_timeout`, `detach`, or a
  scope to control the lifecycle.

## Task lifecycle: finish, cancel, timeout, detach

Each task has its own result slot, a cancellation flag, and a finished flag.

| Builtin | Signature | Ownership | Behavior |
| --- | --- | --- | --- |
| `await(task)` | `Task<T> -> T` | Move | Wait for the result. |
| `await_timeout(task, ms)` | `Task<T>, Int -> Option<T>` | Move task | Wait up to `ms` milliseconds. `None` on timeout; the task keeps running in the background. |
| `detach(task)` | `Task<T> -> Unit` | Move | Drop the handle and let the task finish in the background. |
| `is_finished(task)` | `&Task<T> -> Bool` | Borrow | True after the task has completed. |
| `cancel(task)` | `&Task<T> -> Unit` | Borrow | Ask the task to stop. Cooperative. |
| `is_cancelled()` | `() -> Bool` | none | True when the current task was asked to stop. |

Cancellation is **cooperative**: `cancel(task)` only sets the flag. The task
must check `is_cancelled()` and return early. A task that never checks the flag
runs to completion.

```ember
import std::time

fn main() {
    let worker = spawn(|| -> Int {
        while !is_cancelled() {
            time::sleep_ms(1)
        }
        return 7
    })
    time::sleep_ms(20)
    cancel(worker)
    print(await(worker))      // 7
}
```

Timeout:

```ember
let slow = spawn(|| -> Int {
    time::sleep_ms(80)
    return 5
})
match await_timeout(slow, 5) {
    Some(v) => { print(v) }
    None => { print(-1) }     // -1: timed out, task still runs
}
```

Tasks that are still running when their handle is dropped simply continue and
their result is discarded.

## Channels: `channel`, `send`, `recv`, `close`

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

- `channel()` takes no arguments and returns a fresh unbounded `Channel<T>`;
  its element type is inferred from later uses (a fresh inference variable when
  unconstrained).
- `channel_bounded(capacity)` takes an `Int` capacity (at least 1; otherwise it
  panics with `channel capacity must be at least 1`) and returns a
  `Channel<T>` that holds at most `capacity` values. `send` waits while the
  buffer is full.
- `send(ch, value)` requires `Channel<T>` as its first argument and a value of
  the channel's element type. It returns `Unit`. On a bounded full channel it
  waits for space. On a closed channel it panics with `channel closed`.
- `recv(ch)` requires a `Channel<T>` and returns a `T`, blocking until a value
  is available. After `close`, it returns queued values and then panics with
  `channel closed` when none are left.
- `close(ch)` marks the channel closed and wakes all blocked senders and
  receivers. Later `send` panics; `recv` drains the queue and then panics.
- `Channel<T>` is **`Copy`** (a shared handle): cloning or passing the handle
  shares the same channel. Equality compares handle identity (`Arc::ptr_eq`);
  debug output is `Channel`.
- Channels are FIFO and **multi-producer, multi-consumer**: any number of
  tasks may send and receive on the same channel. Internally a channel is a
  `VecDeque` protected by a mutex with two condition variables (not empty / not
  full).

### Non-blocking and timed channel operations

| Builtin | Signature | Returns |
| --- | --- | --- |
| `try_send(ch, value)` | `Channel<T>, T` | `Bool`: false when full or closed; moves `value` |
| `try_recv(ch)` | `Channel<T>` | `Option<T>`: `None` when empty right now |
| `send_timeout(ch, value, ms)` | `Channel<T>, T, Int` | `Bool`: false on timeout or when closed |
| `recv_timeout(ch, ms)` | `Channel<T>, Int` | `Option<T>`: `None` on timeout or when closed and empty |

All four borrow the channel handle. `try_send`, `send_timeout`, and
`recv_timeout` never block the caller. `try_recv` and `recv_timeout` return
`None` instead of panicking on an empty or closed channel.

```ember
let ch: Channel<Int> = channel_bounded(2)
print(try_send(ch, 1))          // true
print(try_send(ch, 2))          // true
print(try_send(ch, 3))          // false: full
print(recv_timeout(ch, 10))     // Some(1)
print(try_recv(ch))             // Some(2)
print(try_recv(ch))             // None
```

There is still no `select` over several channels.

## Structured concurrency: scopes

A scope is an `Int` handle that owns a group of tasks. Tasks attached to a
scope are waited for together, and one `scope_cancel` cancels them all.

| Builtin | Signature | Ownership | Behavior |
| --- | --- | --- | --- |
| `scope_new()` | `() -> Int` | none | Create a scope handle. |
| `scope_attach(scope, task)` | `Int, Task<T> -> Unit` | Borrow scope, Move task | Add a task to the scope. |
| `scope_wait(scope)` | `Int -> Unit` | Borrow | Wait for every attached task. Waits for all of them even when one panics, then reports `spawned task panicked`. |
| `scope_cancel(scope)` | `Int -> Unit` | Borrow | Ask every attached task (and tasks attached later) to stop. |

```ember
let group = scope_new()
let counter = sync::atomic_new(0)
var i = 0
while i < 4 {
    let t = spawn(|| -> Int {
        sync::atomic_add(counter, 1)
        return 0
    })
    scope_attach(group, t)
    i = i + 1
}
scope_wait(group)
print(sync::atomic_load(counter))   // 4
```

`std::task` also provides `group_new`, `group_attach`, `group_wait`, and
`group_cancel` wrappers. Results of attached tasks are discarded; send values
through a channel or a `std::sync` handle when the parent needs them. Calling
`scope_wait` clears the attached list, so the same scope can be reused.

## Thread pool: `std::task`

`std::task` provides a fixed pool of worker threads. Jobs are zero-argument
closures `fn() -> Unit`; they run on pool threads and are not tied to a task
handle. Pool handles are `Int` values (`Copy`), so they can be shared with
tasks.

| Function | Returns |
| --- | --- |
| `pool_new(workers)` | `Int` (handle; values below 1 become 1 worker) |
| `pool_submit(pool, job)` | `Bool` (false when the pool is shut down; `job` is `fn() -> Unit`) |
| `pool_wait(pool)` | `Unit` (wait until all submitted jobs finish) |
| `pool_shutdown(pool)` | `Unit` (run queued jobs, stop workers, free the handle) |

```ember
import std::sync
import std::task as task

fn main() {
    let pool = task::pool_new(2)
    let done = sync::atomic_new(0)
    var i = 0
    while i < 20 {
        let job = || {
            sync::atomic_add(done, 1)
        }
        let ok = task::pool_submit(pool, job)
        i = i + 1
    }
    task::pool_wait(pool)
    print(sync::atomic_load(done))      // 20
    task::pool_shutdown(pool)
}
```

A job that panics is caught by the worker; the pool stays usable. `pool_wait`
does not stop the workers; call `pool_shutdown` when finished. After shutdown,
the handle is invalid.

## Synchronization primitives: `std::sync`

All `std::sync` primitives are shared through `Int` handles (`Copy`) backed by
runtime mutexes, atomics, condition variables, and barriers. They work with
`spawn`, scopes, and thread-pool jobs.

| Function | Returns |
| --- | --- |
| `mutex_new(value)` / `mutex_get` / `mutex_set` / `mutex_add` | `Int` handle / `Int` / `Unit` / `Int` |
| `atomic_new(value)` / `atomic_load` / `atomic_store` / `atomic_add` / `atomic_sub` / `atomic_cas` | `Int` handle / `Int` / `Unit` / `Int` / `Int` / `Bool` |
| `atomic_bool_new(value)` / `atomic_bool_load` / `atomic_bool_store` | `Int` handle / `Bool` / `Unit` |
| `rwlock_new(value)` / `rwlock_get` / `rwlock_set` / `rwlock_add` | `Int` handle / `Int` / `Unit` / `Int` |
| `semaphore_new(permits)` / `semaphore_acquire` / `semaphore_try_acquire` / `semaphore_release` / `semaphore_available` | `Int` handle / `Unit` / `Bool` / `Unit` / `Int` |
| `barrier_new(count)` / `barrier_wait` | `Int` handle / `Unit` |

`mutex_*`, `atomic_*`, and `rwlock_*` protect only an `Int` (or `Bool`); there
are no generic shared-value handles yet.

## Data-race prevention

Ember prevents data races with three rules:

1. **Moves into tasks.** `spawn` moves the function value and every argument.
   A non-`Copy` value passed to a task cannot be used by the parent afterwards
   (ownership error: `use of moved value`). Shared data must therefore be
   explicitly shared.
2. **Synchronized sharing only.** The only shared mutable state is behind
   `Channel<T>` (mutex + condition variables) and `std::sync` handles (mutex,
   rwlock, atomics, semaphore, barrier). Plain `Int`, `Bool`, `String`, arrays,
   structs, and enums are copied into closures; closures over outer locals do
   not see later mutations. There are no mutable globals.
3. **Task handles stay single-owner.** `Task` cannot be cloned (`clone(task)`
   is a type error) and cannot be captured by a closure (type error: `a
   \`Task\` value cannot be captured by a closure`). Await, time out, or detach
   the task in the function that owns it.

Generated Rust still checks `Send`/`Sync` as a backstop; a failure there is a
backend error.

## Types and ownership summary

| Construct | Types | Ownership behavior |
| --- | --- | --- |
| `spawn(f, args...)` | `fn(args...) -> R` -> `Task<R>` | all arguments Move |
| `await(t)`, `await_timeout(t, ms)`, `detach(t)` | `Task<T>` -> `T` / `Option<T>` / `Unit` | task Move |
| `cancel(t)`, `is_finished(t)` | `&Task<T>` | task Borrow |
| `channel()` | `() -> Channel<T>` | fresh `Copy` handle |
| `channel_bounded(cap)` | `Int -> Channel<T>` | fresh `Copy` handle |
| `send(ch, x)`, `try_send(ch, x)`, `send_timeout(ch, x, ms)` | `Channel<T>, T[, Int]` | channel Borrow, value Move |
| `recv(ch)`, `try_recv(ch)`, `recv_timeout(ch, ms)`, `close(ch)` | `Channel<T>[, Int]` | channel Borrow |
| `scope_new()` | `() -> Int` | handle is `Int` (`Copy`) |
| `scope_attach(s, t)` | `Int, Task<T>` | scope Borrow, task Move |
| `scope_wait(s)`, `scope_cancel(s)` | `Int` | scope Borrow |

`Task<T>` is non-`Copy`; `Channel<T>`, function values, and `Int` handles are
`Copy`. The runtime's `Task` has debug output `Task`, always-false equality, no
ordering, and a `Clone` implementation that panics with `Task values cannot be
cloned`; the type checker rejects `clone(task)` and closure capture of tasks,
so valid programs do not reach that panic.

## Relationship to the rest of the language

- Blocks are statements, so `spawn`, `recv`, and the other builtins are used as
  expressions whose results are bound or printed; there is no `async`/`await`
  syntax beyond the `await(task)` builtin call.
- `match` can inspect `Option` results from `await_timeout`, `try_recv`, and
  `recv_timeout`, and results received from channels.
- Closures passed to `spawn` clone captured non-`Copy` values, so mutations to
  outer locals after spawning are not visible to the task; tasks communicate
  through channels, sync handles, or task results.
- There are no globals and no `select`.

## Known limits

- Cancellation is cooperative; an uninterruptible task runs to completion.
  Blocking calls (`recv`, `await`, `time::sleep_ms`) are not cancelled
  automatically.
- Timeouts only stop waiting; the task keeps running in the background. There
  is no forced kill of a running task.
- The thread pool takes zero-argument closures with a `Unit` result. There is
  no `join` handle per pool job, no priority queue, and no work stealing;
  `pool_wait` waits for the whole pool.
- Scopes discard task results and support only one task type at a time via
  `scope_attach` (tasks may have different result types because each is erased
  on attach).
- `Channel<T>` has no `select` over several channels.
- `std::sync` handles protect only `Int`/`Bool` state, not arbitrary values.
- Panics in child tasks propagate as `spawned task panicked` when awaited or
  when their scope is waited.
- `Task` has no useful equality/ordering/clone semantics; its `Clone` panics
  and `PartialEq` is always false.
- There is no static data-race analysis pass beyond the ownership, task-capture,
  and `Send`/`Sync` checks described above.
