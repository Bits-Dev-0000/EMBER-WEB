---
title: "15. Concurrency"
description: "Tasks, cancellation, timeouts, channels, scopes, thread pools, sync primitives, and limits."
---

Ember concurrency is built from tasks started with `spawn`, typed channels, structured-concurrency scopes, a thread pool in `std::task`, and synchronization handles in `std::sync`. There is no `async` syntax and no shared mutable global state.

## How it works

```ember
fn worker(value: Int) -> Int {
    return value * 2
}

fn main() {
    let first = spawn(worker, 20)
    let second = spawn(worker, 21)
    print(await(first) + await(second))
}
```

### Tasks and lifecycle

- `spawn(f, args...)` starts `f(args...)` on a new OS thread and returns `Task<R>`. `spawn` requires at least one argument (the function). The arguments are **moved** into the child task.
- `await(task)` waits for the task and returns its result. It **moves** the task handle.
- `await_timeout(task, ms)` waits up to `ms` milliseconds and returns `Option<T>`. `None` means the timeout passed; the task keeps running in the background.
- `detach(task)` drops the handle and lets the task finish in the background.
- `is_finished(task)` borrows the task and returns `Bool`.
- `cancel(task)` borrows the task and asks it to stop. Cancellation is **cooperative**: the task checks `is_cancelled()` (true inside a task that was asked to stop) and returns early.
- If the child panics, awaiting it or waiting on its scope reports `spawned task panicked`.
- `Task<T>` is not `Copy`. `clone(task)` and capturing a task in a closure are compile errors. Its runtime `Clone` panics, and `PartialEq` always returns false.

### Channels

```ember
fn producer(ch: Channel<Int>) {
    send(ch, 1)
    send(ch, 2)
    send(ch, 3)
}

fn main() {
    let ch: Channel<Int> = channel_bounded(4)
    let t = spawn(producer, ch)
    print(recv(ch))
    print(recv(ch))
    print(recv(ch))
    await(t)
}
```

- `channel()` creates a fresh **unbounded** typed channel; `channel_bounded(cap)` creates one that holds at most `cap` values. The type parameter is inferred from use or written as `Channel<T>`.
- `Channel<T>` is a **`Copy` shared handle**: passing it to a task or storing it does not move it. Two handles refer to the same channel. Channels are multi-producer, multi-consumer FIFO queues.
- `send(ch, value)` borrows the channel and moves the value into it. On a full bounded channel it waits for space. `recv(ch)` borrows the channel and blocks until a value arrives.
- `try_send(ch, value)` returns `Bool` (false when full or closed) without waiting. `try_recv(ch)` returns `Option<T>` (`None` when empty right now).
- `send_timeout(ch, value, ms)` returns `Bool` (false on timeout or closed). `recv_timeout(ch, ms)` returns `Option<T>` (`None` on timeout or when closed and empty).
- `close(ch)` marks the channel closed: later `send` panics with `channel closed`; `recv` returns values already queued, then panics with `channel closed`. The try/timeout operations return false/`None` instead of panicking.
- There is no `select` over several channels.

### Structured concurrency

A scope is an `Int` handle that owns a group of tasks:

```ember
let group = scope_new()
let done = sync::atomic_new(0)
var i = 0
while i < 4 {
    let t = spawn(|| -> Int {
        sync::atomic_add(done, 1)
        return 0
    })
    scope_attach(group, t)
    i = i + 1
}
scope_wait(group)
print(sync::atomic_load(done))      // 4
```

- `scope_new()` creates the scope handle.
- `scope_attach(scope, task)` adds a task. The task is **moved** into the scope.
- `scope_wait(scope)` waits for every attached task, even if one panics, and then reports `spawned task panicked`.
- `scope_cancel(scope)` asks every attached task (and tasks attached later) to stop.
- `std::task` provides `group_new`, `group_attach`, `group_wait`, and `group_cancel` wrappers. Results of attached tasks are discarded; send values through a channel or a `std::sync` handle.

### Thread pool

`std::task` provides a fixed pool of worker threads:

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

- `pool_new(workers)` returns a `Copy` `Int` handle with at least one worker.
- `pool_submit(pool, job)` queues a `fn() -> Unit` closure and returns `Bool` (false after shutdown).
- `pool_wait(pool)` waits until all submitted jobs finish; `pool_shutdown(pool)` runs queued jobs, stops the workers, and frees the handle.
- A panicking job is caught by the worker; the pool stays usable.

### Synchronization primitives

`std::sync` shares `Int`/`Bool` state through `Int` handles: mutexes (`mutex_*`), atomics (`atomic_*`, `atomic_bool_*`), reader-writer locks (`rwlock_*`), counting semaphores (`semaphore_*`), and barriers (`barrier_*`). Handles are `Copy` and safe to use from many tasks.

### Thread-safety rules

Ownership prevents data races at compile time: a non-`Copy` value moved into `spawn` cannot be used by the parent. Mutable state is shared only through channels and `std::sync` handles; there are no mutable globals, and closures do not see later changes to outer locals. `Task` handles stay single-owner: they cannot be cloned or captured by a closure.

## Pros

- A small builtin set covers tasks, cancellation, timeouts, channels, and scopes.
- Bounded channels and timed operations avoid busy loops and unbounded buffering.
- Structured scopes make it easy to wait for or cancel a group of tasks together.
- Thread pools reuse workers for many small jobs.
- The type system prevents sharing non-`Copy` data between parent and child.

## Cons

- Cancellation is cooperative; an uninterruptible task runs to completion.
- Timeouts stop waiting but do not stop the task.
- `std::sync` shares only `Int`/`Bool` state through handles, not arbitrary values.
- There is no `select` over several channels.
- Pool jobs take no arguments and return `Unit`; there is no per-job join handle.
- `recv` and `await` can still block forever; use `recv_timeout`, `await_timeout`, or a known send count.
- `Task<T>` has surprising `Clone` and `PartialEq` behaviour if constructed through unsafe paths; valid Ember code is rejected earlier.

## Consistency implications

Because `spawn` moves its arguments, a `Channel<T>` or `std::sync` handle is the usual way to keep both sides connected (handles are `Copy`). Because `await`, `await_timeout`, and `detach` move the task, each task is consumed once. Because `scope_attach` moves the task, the scope owns it afterwards. Because `recv` borrows the channel, the handle stays usable after receiving. Because `send` moves the value, a sent `String` or array cannot be used again.

## Effects

Structure concurrent programs as a fixed set of worker tasks or a `std::task` pool receiving work over bounded channels. Check `is_cancelled()` in long-running tasks. Use `std::sync` atomics or mutexes for shared counters. Avoid unbounded spawning. See the [concurrency reference](/docs/ember/concurrency) for the full runtime details.
