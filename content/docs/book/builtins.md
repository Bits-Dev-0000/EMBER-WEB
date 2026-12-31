---
title: "Appendix C: Built-in Functions"
description: "The nine builtins, their exact argument rules, and their return types."
---

Ember has exactly nine built-in functions. They are ordinary identifiers with special meaning in type checking and cannot be redefined.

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
| `recv(ch)` | Blocks until a value is available and returns it. | Borrows the channel. |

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

### channel, send, recv

- `channel()` takes zero arguments. The element type comes from how the channel is used, or from an explicit `Channel<T>` annotation.
- `Channel<T>` is `Copy` as a shared handle. Equality compares handle identity (`Arc::ptr_eq`).
- Channels are unbounded FIFO queues. There is no close, select, timeout, or try_recv.
- `send` moves the value; `recv` blocks until a value is available.
- Operations on a closed channel panic with `channel closed`.

## Pros

- Nine names cover output, measurement, arrays, tasks, and channels.
- Ownership rules on builtins are documented and checked at compile time.
- `print` and `len` borrow, so they never consume your values.

## Cons

- There is no string-to-int, int-to-string, input, exit, or file builtin.
- No channel close or non-blocking receive means `recv` can hang.
- `print_debug` and `print` formats cannot be customized.

## Consistency implications

Because builtins are special-cased in type checking, their names cannot be reused for user functions. Because `push` requires a local `var`, arrays passed as function parameters cannot be appended to unless they are returned and reassigned. Because `spawn` requires at least one argument, there is no zero-argument spawn; pass a dummy value or a closure that ignores it.

## Effects

Design APIs to return new arrays instead of pushing into parameters. Use `Channel<T>` passed by value (it is `Copy`) for communication. Guard `recv` with a known number of sends to avoid blocking forever.
