---
title: "12. Errors and Diagnostics"
description: "How Ember reports errors, why there is no Result or panic in the language, and how to design around it."
---

Ember reports problems at compile time through diagnostics and at run time through panics inside the generated Rust. There is no error type in the language.

## How it works

### Compile-time diagnostics

Diagnostics have the form:

```console
error[ownership]: use of moved value `name`
  --> hello.emb line 4, column 12
```

- The bracket names the failing phase: `error[lex]`, `error[parse]`, `error[import]`, `error[type]`, `error[ownership]`.
- One diagnostic carries one source span, printed as a line and column. It does not show a source snippet or a caret, and import errors do not name a filename.
- `lex`, `parse`, and `import` stop at the first error. `type` and `ownership` collect multiple errors.
- If the backend `rustc` fails, the compiler reports `error: Rust backend failed:` followed by `rustc`'s stderr.
- `emberc check` runs the front end only. The exit code is 0 for success, 1 for user/program errors, and 2 for usage errors.

### Run-time failures

There are no exceptions or `Result` types. Run-time failures are panics in the generated Rust:

- Out-of-bounds array indexing panics.
- `Task<T>` clone panics; `PartialEq` on tasks always returns false.
- Channel operations on a closed channel panic with `channel closed`.
- `recv` blocks until a value arrives.
- Waiting on a task whose child panicked reports `spawned task panicked`.
- `push` on a captured or immutable array is rejected at compile time rather than at run time.

Because there is no `panic!`, no `?`, and no `Result`, functions either return a value or do not return.

## Pros

- Compile errors point at a phase and an exact position, which makes the pipeline easy to understand.
- Early phases failing fast avoids cascading noise.
- No error-propagation syntax means every function signature is about its value only.

## Cons

- No way to report recoverable failure in the type system; callers must use sentinel values, units, or printing.
- No source snippets or carets in diagnostics; you must open the location by hand.
- Type and ownership errors can arrive together in one run, sometimes with overlapping fixes.
- Only one span per error, so errors involving two places point at one of them.

## Consistency implications

Because there is no `Result`, APIs that can fail either panic (like indexing) or return a sentinel (`-1` for an index search, an empty string, a Bool flag). Because there is no `try`/`?`, multi-step failure handling is written with `if`/`else` and early `return` statements. Because `print` rejects `Unit`, functions used only for output return `Unit` and cannot be printed.

## Effects

Check inputs before indexing and dividing. Use `emberc check` before `emberc run` when iterating on types. Keep functions small so a line-and-column diagnostic is easy to find. When a program needs to signal failure, choose a documented sentinel convention and test it with `forge test` or example runs.
