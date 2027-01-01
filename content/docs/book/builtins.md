---
title: "Appendix C: Built-in Functions"
description: "The builtins, their exact argument rules, and their return types."
---

Ember has thirty-two built-in functions. They are ordinary identifiers with special meaning in type checking and cannot be redefined. Many more operations live in the [standard library modules](/docs/book/stdlib) (`std::fs`, `std::io`, `std::collections`, `std::string`, `std::net`, `std::time`, `std::process`, `std::env`, `std::sync`, `std::task`, `std::error`), which wrap reserved native `std_*` built-ins.

## Reference

| Builtin | Signature / behaviour | Ownership |
| --- | --- | --- |
| `print(value)` | Prints a value followed by a newline. Rejects `Unit`. Returns `Unit`. | Borrows `value`. |
| `print_debug(value)` | Prints the debug representation of a value. Rejects `Unit`. Returns `Unit`. | Borrows `value`. |
| `len(value)` | Length of a `String` (characters) or array (`Int`). | Borrows `value`. |
| `push(array, value)` | Appends to an array. Result `Unit`. | Borrows `array`, moves `value`. |
| `spawn(f, args...)` | Starts `f(args...)` on a new OS thread. Returns `Task<R>`. Needs at least the function argument. | Moves `args` into the task. |
| `await(task)` | Waits for a `Task<T>` and returns `T`. | Moves the task. |
| `channel()` | Creates a fresh `Channel<T>`. Type `T` is inferred from use. | Returns a `Copy` shared handle. |
| `send(ch, value)` | Sends a value on a channel (waits while a bounded channel is full). Result `Unit`. | Borrows the channel, moves `value`. |
| `recv(ch)` | Blocks until a value is available and returns it. After `close`, returns queued values and then panics. | Borrows the channel. |
| `close(ch)` | Marks a channel closed. Later `send` panics with `channel closed`. | Borrows the channel. |
| `channel_bounded(cap)` | Creates a `Channel<T>` that holds at most `cap` values. | Borrows `cap`. |
| `try_send(ch, value)` | Sends without waiting. Returns `Bool` (false when full or closed). | Borrows the channel, moves `value`. |
| `try_recv(ch)` | Receives without waiting. Returns `Option<T>` (`None` when empty). | Borrows the channel. |
| `send_timeout(ch, value, ms)` | Waits up to `ms` milliseconds for space. Returns `Bool` (false on timeout or closed). | Borrows the channel, moves `value`. |
| `recv_timeout(ch, ms)` | Waits up to `ms` milliseconds for a value. Returns `Option<T>` (`None` on timeout or closed+empty). | Borrows the channel. |
| `cancel(task)` | Asks a task to stop (cooperative). Result `Unit`. | Borrows the task. |
| `is_cancelled()` | True when the current task was asked to stop. Returns `Bool`. | Takes no arguments. |
| `is_finished(task)` | True after the task has completed. Returns `Bool`. | Borrows the task. |
| `await_timeout(task, ms)` | Waits up to `ms` milliseconds for the task result. Returns `Option<T>`. | Moves the task. |
| `detach(task)` | Drops the handle and lets the task finish in the background. Result `Unit`. | Moves the task. |
| `scope_new()` | Creates a structured-concurrency scope handle. Returns `Int`. | Takes no arguments. |
| `scope_attach(scope, task)` | Adds a task to a scope. Result `Unit`. | Borrows the scope, moves the task. |
| `scope_wait(scope)` | Waits for every task attached to the scope. Result `Unit`. | Borrows the scope. |
| `scope_cancel(scope)` | Cancels every task attached to the scope. Result `Unit`. | Borrows the scope. |
| `str(value)` | Turns `Int`, `Float`, `Bool`, or `String` into a `String`. | Borrows `value`. |
| `to_int(value)` | Truncates a `Float` to `Int`. | Borrows `value`. |
| `to_float(value)` | Converts an `Int` to `Float`. | Borrows `value`. |
| `parse_int(text)` | Parses decimal or `0x` hex text as `Option<Int>` (`None` when invalid). | Borrows `text`. |
| `parse_float(text)` | Parses text as `Option<Float>` (`None` when invalid). | Borrows `text`. |
| `format_float(value, decimals)` | Formats a `Float` with a fixed number of decimals (clamped to 0–15). | Borrows both arguments. |
| `assert(cond)` / `assert(cond, message)` | Panics with `assertion failed` or `message` when `cond` is `false`. Result `Unit`. | Borrows its arguments. |
| `clone(value)` | Returns an independent copy of `value` with the same type. Rejects `Task`. | Borrows `value`. |

## Detailed rules

### print and print_debug

- Exactly one argument. `print()` or `print(a, b)` is an error.
- The argument may not have type `Unit`.
- Both accept every other type: primitives, strings, arrays, structs, enums, tasks, channels, function values.
- `print_debug` prints a debug form. Use it when you want to inspect a composite value.

### len

- Accepts a `String` or any array `[T]`.
- Returns `Int`. For strings, it counts characters; for arrays, elements.
- Rejects any other type (`len(5)` is an error).

### push

- First argument must be a mutable, non-captured local `var` binding holding an array.
- The second argument is moved into the array. Its type must match the element type.
- `let xs = [1]` then `push(xs, 2)` is an error (`cannot push to immutable variable`).
- Pushing inside a closure to a captured array is rejected (`cannot push to captured variable`).

### spawn and await

- `spawn(f, args...)` requires the first argument to be a function value or named function with a matching `fn(...)` type, plus the right number of arguments. `spawn` with no arguments is an error.
- The child runs on a new OS thread. For many small jobs, use the thread pool in `std::task` (`pool_new`, `pool_submit`, `pool_wait`, `pool_shutdown`).
- `await(task)` requires a `Task<T>` and returns `T`. It moves the task, so each task is awaited at most once.
- If the child panics, awaiting it reports `spawned task panicked`.
- `Task<T>` is not `Copy`. `clone(task)` and capturing a task in a closure are type errors. Its runtime `Clone` panics, and `PartialEq` always returns false.
- `await_timeout(task, ms)` returns `Option<T>`; `None` means the timeout passed and the task keeps running. `detach(task)` drops the handle.
- `cancel(task)` sets a flag that the task reads with `is_cancelled()`. Cancellation is cooperative: a task that never checks the flag runs to completion. `is_finished(task)` reports whether the task has completed.
- `scope_new()` returns an `Int` handle; `scope_attach(scope, task)` adds a task; `scope_wait(scope)` waits for all attached tasks; `scope_cancel(scope)` cancels them all.

### channel, send, recv, close, and non-blocking operations

- `channel()` takes zero arguments and creates an unbounded FIFO channel. `channel_bounded(cap)` creates a channel that holds at most `cap` values and makes `send` wait for space.
- The element type comes from how the channel is used, or from an explicit `Channel<T>` annotation.
- `Channel<T>` is `Copy` as a shared handle. Equality compares handle identity (`Arc::ptr_eq`). Channels are multi-producer, multi-consumer.
- `send` moves the value; `recv` blocks until a value is available.
- `try_send(ch, v)` returns `Bool` (false when full or closed). `try_recv(ch)` returns `Option<T>` (`None` when empty right now).
- `send_timeout(ch, v, ms)` returns `Bool` (false on timeout or closed). `recv_timeout(ch, ms)` returns `Option<T>` (`None` on timeout or when closed and empty).
- `close(ch)` marks the channel closed. A later `send` panics with `channel closed`; `recv` returns values that are already queued, then panics with `channel closed` when none are left.
- `recv` on an open channel with no sender can still block forever. Use `recv_timeout`, `try_recv`, a known number of sends, or `close` plus a known send count. There is no `select` over several channels.

### str, to_int, to_float, parse_int, parse_float, format_float

- `str(value)` works on `Int`, `Float`, `Bool`, and `String`, and returns a `String`. `str(42) + "!"` is `"42!"`.
- `to_int(value)` takes a `Float` and returns an `Int` by truncating toward zero (`to_int(3.9)` is `3`). Out-of-range values saturate.
- `to_float(value)` takes an `Int` and returns a `Float` (`to_float(2)` is `2.0`).
- `parse_int(text)` takes a `String` and returns `Option<Int>`. It ignores surrounding spaces and accepts decimal and `0x`/`0X` hex text.
- `parse_float(text)` takes a `String` and returns `Option<Float>`.
- `format_float(value, decimals)` takes a `Float` and an `Int` and returns the number with a fixed number of decimals (`format_float(3.14159, 3)` is `"3.142"`); the decimal count is clamped to 0–15.
- Other argument types are type errors.

### assert

- `assert(cond)` takes one `Bool`. If it is `false`, the program panics with `assertion failed`.
- `assert(cond, message)` takes a `Bool` and a `String`. If the condition is `false`, the program panics with `message`.
- `assert` is used by `emberc test` and `forge test`, and is available in normal programs.

### clone

- `clone(value)` takes one argument of any type except `Task<T>` and returns an independent copy of the same type.
- It borrows `value`, so the original stays usable after the call.
- Generated Rust emits `(value).clone()`. For `Copy` types this is a cheap copy; for `String`, arrays, structs, and enums it copies the value.
- `clone` on a `Task` is a type error (`clone` cannot clone a `Task` value); a wrong argument count is also an error.

## Pros

- Builtins cover output, measurement, arrays, tasks with cancellation and timeouts, unbounded and bounded channels with non-blocking operations, structured scopes, conversions, explicit copies, and simple checks.
- Ownership rules on builtins are documented and checked at compile time.
- `print`, `len`, `str`, `to_int`, `to_float`, `parse_int`, `parse_float`, `format_float`, `assert`, and `clone` borrow their arguments, so they never consume your values.

## Cons

- There is no input, exit, or file builtin.
- No `panic!` builtin and no `select` over several channels; unsupported number formats need hand-written parsing.
- Cancellation is cooperative and timeouts do not stop a running task.
- `print_debug` and `print` formats cannot be customized.

## Consistency implications

Because builtins are special-cased in type checking, their names cannot be reused for user functions. Because `push` requires a local `var`, arrays passed as function parameters cannot be appended to unless they are returned and reassigned. Because `spawn` requires at least one argument, there is no zero-argument spawn; pass a dummy value or a closure that ignores it. Because `close` borrows the channel handle, every copy of the handle sees the channel as closed. Because `await_timeout` and `detach` move the task, the task is consumed once; use `is_finished` or `cancel` when the task must stay usable.

## Effects

Design APIs to return new arrays instead of pushing into parameters. Use `Channel<T>` passed by value (it is `Copy`) for communication, and bounded channels plus `recv_timeout` to keep latency predictable. Check `is_cancelled()` in long loops. Use `scope_attach`/`scope_wait` to tie child tasks to the code that needs them. Use `str`, `to_int`, `to_float`, `parse_int`, `parse_float`, and `format_float` for explicit conversions and formatting.
