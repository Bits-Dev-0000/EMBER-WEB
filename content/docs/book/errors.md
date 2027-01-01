---
title: "13. Errors and Diagnostics"
description: "How Ember reports errors, why there is no Result or panic in the language, and how to design around it."
---

Ember reports problems at compile time through diagnostics and at run time through panics inside the generated Rust. Expected failures use values: the built-in `Result<T, E>` and `Option<T>` enums, the `?` operator, and the `std::error` helpers. There is no `panic!` builtin.

## How it works

### Compile-time diagnostics

Diagnostics have the form:

```console
error[ownership]: use of moved value `name`
  --> hello.emb:4:12
  |
4 |     greet(name)
  |           ^
  = help: clone it first with `clone(x)`, assign a new value, or avoid the earlier move
```

- The bracket names the failing phase: `error[lex]`, `error[parse]`, `error[import]`, `error[type]`, `error[ownership]`.
- One diagnostic carries one source span, printed as `file:line:column`. The CLI adds the source line, a `^` caret, and a `= help:` suggestion when available.
- `lex`, `parse`, and `import` stop at the first error. `type` and `ownership` collect multiple errors.
- If the backend `rustc` fails, the compiler reports `error: Rust backend failed:` followed by `rustc`'s stderr.
- `emberc check` runs the front end only. The exit code is 0 for success, 1 for user/program errors, and 2 for usage errors.

### Run-time failures

The language has a built-in generic `Result<T, E> { Ok(T), Err(E) }` enum (and `Option<T> { Some(T), None }`), and `std::error` adds an `Error { message, code }` struct plus helpers (`is_ok`, `is_err`, `unwrap_or`, `ok_or`, `and_then`). The `?` operator unwraps `Ok`/`Some` and returns early on `Err`/`None` when the enclosing function returns `Result` or `Option`. Run-time failures are panics in the generated Rust:

- Out-of-bounds array indexing panics.
- `Task<T>` clone panics; `PartialEq` on tasks always returns false.
- Channel operations on a closed channel panic with `channel closed`.
- `recv` blocks until a value arrives.
- Waiting on a task whose child panicked reports `spawned task panicked`.
- `push` on a captured or immutable array is rejected at compile time rather than at run time.

Because there is no `panic!`, fallible functions return a `Result<T, E>` or `Option<T>` and callers use `?` or `match` to handle failure.

## Pros

- Compile errors point at a phase and an exact position, which makes the pipeline easy to understand.
- Early phases failing fast avoids cascading noise.
- No error-propagation syntax means every function signature is about its value only.

## Cons

- No custom error trait or automatic error conversion; `?` requires the same error type, and callers otherwise use `match` or sentinel values.
- Diagnostics show one source line and one caret; there are no multi-span labels.
- Type errors stop before ownership checking, so type errors can hide ownership errors; fix type errors first.
- Only one span per error, so errors involving two places point at one of them.

## Consistency implications

APIs that can fail either panic (like array indexing), return `Option<T>`/`Result<T, E>` for the caller to `?` or `match`, or return a sentinel (`-1` for an index search, an empty string, a Bool flag). Multi-step failure handling uses `?` inside `Result`/`Option` functions, or `match` and early `return` statements. Because `print` rejects `Unit`, functions used only for output return `Unit` and cannot be printed.

## Effects

Check inputs before indexing and dividing. Use `emberc check` before `emberc run` when iterating on types. Keep functions small so a line-and-column diagnostic is easy to find. When a program needs to signal failure, choose a documented sentinel convention and test it with `forge test` or example runs.
