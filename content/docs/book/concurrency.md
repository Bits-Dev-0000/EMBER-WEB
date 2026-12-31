---
title: "14. Concurrency"
description: "spawn, await, and typed channels: guarantees, failure modes, and limits."
---

Ember concurrency is built from two primitives: tasks started with `spawn` and typed channels created with `channel`. There is no `async` syntax and no shared mutable global state.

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

### Tasks

- `spawn(f, args...)` starts `f(args...)` on a new OS thread and returns `Task<R>`. `spawn` requires at least one argument (the function).
- The arguments are **moved** into the child task.
- `await(task)` waits for the task and returns its result. It **moves** the task handle.
- If the child panics, `await` reports `spawned task panicked`.
- `Task<T>` is not `Copy`. Its `Clone` panics, and `PartialEq` always returns false.

### Channels

```ember
fn producer(ch: Channel<Int>) {
    send(ch, 1)
    send(ch, 2)
    send(ch, 3)
}

fn main() {
    let ch: Channel<Int> = channel()
    let t = spawn(producer, ch)
    print(recv(ch))
    print(recv(ch))
    print(recv(ch))
    await(t)
}
```

- `channel()` creates a fresh typed channel; the type parameter is inferred from use or written as `Channel<T>`.
- `Channel<T>` is a **`Copy` shared handle**: passing it to a task or storing it does not move it. Two handles refer to the same channel.
- `send(ch, value)` borrows the channel and moves the value into it. `recv(ch)` borrows the channel and blocks until a value arrives, returning it.
- Channels are unbounded FIFO queues. There is no `select`, timeout, or `try_recv`.
- `close(ch)` marks the channel closed: later `send` panics with `channel closed`; `recv` returns values already queued, then panics with `channel closed`.
- Operations on a closed channel panic with `channel closed`.
- Channel equality compares handle identity (`Arc::ptr_eq`).

### Thread-safety rules

Ownership prevents data races at compile time: a non-`Copy` value moved into `spawn` cannot be used by the parent. Mutable state is shared through channels, not references.

## Pros

- A tiny concurrency surface: six builtins cover tasks, messaging, and closing.
- The type system prevents sharing non-`Copy` data between parent and child.
- Channels carry typed values, so no casting is needed.

## Cons

- No thread pool: every `spawn` creates an OS thread.
- No async syntax, no select, no timeouts.
- `recv` blocks; a program can hang waiting for a value.
- `Task<T>` has surprising `Clone` and `PartialEq` behaviour.
- Channel equality is handle identity, not structural equality of contents.

## Consistency implications

Because `spawn` moves its arguments, a `Channel<T>` handle is the only convenient way to keep both sides connected (since the handle is `Copy`). Because `await` moves the task, each task is awaited at most once. Because `recv` borrows the channel, the handle stays usable after receiving. Because `send` moves the value, a sent `String` or array cannot be used again.

## Effects

Structure concurrent programs as a fixed set of worker tasks receiving work over channels. Clone-free `Copy` scalars are cheap to send; non-`Copy` payloads move to the receiver. Avoid unbounded spawning. See the [concurrency reference](/docs/ember/concurrency) for the full runtime details.
