---
title: "Appendix C: Built-in Functions"
description: "The builtins, their exact argument rules, and their return types."
---

Ember has fifteen built-in functions. They are ordinary identifiers with special meaning in type checking and cannot be redefined. Many more operations live in the [standard library modules](/docs/book/stdlib) (`std::fs`, `std::io`, `std::collections`, `std::string`, `std::net`, `std::time`, `std::process`, `std::env`, `std::sync`, `std::error`), which wrap reserved native `std_*` built-ins.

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
| `send(ch, value)` | Sends a value on a channel. Result `Unit`. | Borrows the channel, moves `value`. |
| `recv(ch)` | Blocks until a value is available and returns it. After `close`, returns queued values and then panics. | Borrows the channel. |
| `close(ch)` | Marks a channel closed. Later `send` panics with `channel closed`. | Borrows the channel. |
| `str(value)` | Turns `Int`, `Float`, `Bool`, or `String` into a `String`. | Borrows `value`. |
| `to_int(value)` | Truncates a `Float` to `Int`. | Borrows `value`. |
| `to_float(value)` | Converts an `Int` to `Float`. | Borrows `value`. |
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
- The child runs on a new OS thread. There is no thread pool.
- `await(task)` requires a `Task<T>` and returns `T`. It moves the task, so each task is awaited at most once.
- If the child panics, awaiting it reports `spawned task panicked`.
- `Task<T>` is not `Copy`. Its `Clone` panics, and `PartialEq` always returns false.

### channel, send, recv, close

- `channel()` takes zero arguments. The element type comes from how the channel is used, or from an explicit `Channel<T>` annotation.
- `Channel<T>` is `Copy` as a shared handle. Equality compares handle identity (`Arc::ptr_eq`).
- Channels are unbounded FIFO queues.
- `send` moves the value; `recv` blocks until a value is available.
- `close(ch)` marks the channel closed. A later `send` panics with `channel closed`; `recv` returns values that are already queued, then panics with `channel closed` when none are left.
- `recv` on an open channel with no sender can still block forever. Use a known number of sends or `close` plus a known send count.

### str, to_int, to_float

- `str(value)` works on `Int`, `Float`, `Bool`, and `String`, and returns a `String`. `str(42) + "!"` is `"42!"`.
- `to_int(value)` takes a `Float` and returns an `Int` by truncating toward zero (`to_int(3.9)` is `3`). Out-of-range values saturate.
- `to_float(value)` takes an `Int` and returns a `Float` (`to_float(2)` is `2.0`).
- Other argument types are type errors. There is no parsing from `String` to `Int` or `Float` yet.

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

- Builtins cover output, measurement, arrays, tasks, channels, conversions, explicit copies, and simple checks.
- Ownership rules on builtins are documented and checked at compile time.
- `print`, `len`, `str`, `to_int`, `to_float`, `assert`, and `clone` borrow their arguments, so they never consume your values.

## Cons

- There is no input, exit, or file builtin.
- No string parsing (`to_int` from `String`), no `panic!`, and no non-blocking receive or `select`.
- `print_debug` and `print` formats cannot be customized.

## Consistency implications

Because builtins are special-cased in type checking, their names cannot be reused for user functions. Because `push` requires a local `var`, arrays passed as function parameters cannot be appended to unless they are returned and reassigned. Because `spawn` requires at least one argument, there is no zero-argument spawn; pass a dummy value or a closure that ignores it. Because `close` borrows the channel handle, every copy of the handle sees the channel as closed.

## Effects

Design APIs to return new arrays instead of pushing into parameters. Use `Channel<T>` passed by value (it is `Copy`) for communication. Call `close(ch)` when no more values will be sent so a waiting `recv` fails instead of hanging. Use `str`, `to_int`, and `to_float` for explicit conversions.
