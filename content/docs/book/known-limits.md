---
title: "Appendix G: Known Limits and Roadmap"
description: "Current language and toolchain gaps, workarounds, and where changes are most likely."
---

Ember 0.1.0 and Forge 0.1.0 are early releases. This appendix lists what the current implementation does not support, with the workaround for each.

## Language limits

| Missing feature | Current behaviour | Workaround |
| --- | --- | --- |
| Standard library | Eleven embedded `std::` modules (`fs`, `io`, `collections`, `string`, `net`, `time`, `process`, `env`, `sync`, `task`, `error`); `pub`, `mod`, `use`, and `export` are accepted for module layout, but visibility is not enforced and file modules are not loaded. `Map`/`Set` are ordered arrays with linear search, and `hashmap_*` is a String-to-String hash map; `std::sync` shares `Int`/`Bool` handles; `std::net` is blocking only; `std::task` pool jobs take no arguments and return `Unit`. | Use the `std::` modules for common tasks and write helpers in your own files for anything missing. |
| I/O builtins | No input, file, or exit builtins. | Use `print`/`print_debug` for output. Programs end by returning from `main` or by panicking. |
| `panic!` and error traits | `Option<T>` and `Result<T, E>` are built-in enums, `std::error` adds an `Error` value plus helpers, and `?` unwraps `Ok`/`Some` or returns early on `Err`/`None`. There is no `panic!` builtin and no custom error trait or automatic error conversion (`?` needs the same error type). | Return `Option`/`Result`, use `?` or `match`, or use sentinel values or `Bool` flags; guard indexing. |
| Generic hash maps | No generic map type; `std::collections::hashmap_*` is a String-to-String hash map handle, and `Map`/`Set` are array-based. Tuples are now supported. | Use structs and parallel arrays, or `hashmap_*` with `str(...)`/`parse_int(...)`. |
| `for`-else, range step, iterators | `for` supports only `a..b` ranges (end excluded) and arrays. | Use `while` with a manual index for other patterns. |
| `if let`, `let ... else` | Not parsed. | Use `match` or nested `if`. |
| `match` exhaustiveness | Missing variants are compile errors; unreachable arms give warnings. | Cover every variant or add a `_ => { }` arm. |
| `async`/`await` syntax | Only `spawn`/`await` builtins. | Use tasks and channels. |
| Channel `select` | No `select` over several channels. Bounded channels, `try_send`, `try_recv`, `send_timeout`, and `recv_timeout` exist. | Receive from each channel in turn with a timeout, or use one channel and tag messages with a variant. |
| Task cancellation and timeouts | Cancellation is cooperative (`cancel`/`is_cancelled`); `await_timeout` stops waiting but the task keeps running. | Check `is_cancelled()` in long loops; structure work so a timed-out task can finish on its own. |
| Number formatting | `str` converts numbers to text, `format_float(value, decimals)` fixes decimals, and `parse_int`/`parse_float` parse text (`parse_int` accepts decimal and `0x` hex). There is no general width/padding formatter beyond `std::string` helpers. | Compose padding with `std::string` helpers and `+`. |
| Trait objects | Not supported. | Use concrete types and inherent methods. |
| Trait bounds and generic bodies | Bounds are checked at generic call sites and trait impl signatures/missing methods are validated. Each call monomorphizes the body, so trait and inherent method calls resolve against the concrete type argument. There is no runtime dispatch through a bound. | Use bounds to require impls at call sites; methods in a generic body must exist on every concrete type the function is called with. |
| Unused generic code | Unused generic struct and enum declarations are validated with placeholder types and can report errors; unused generic function bodies are not type-checked until called. | Call each generic helper from a test or example to check its body. |
| Macros, `unsafe`, attributes | Not supported. | Write plain functions. |
| Explicit borrow/lifetime syntax | No `&`; borrows are inferred and there is no full borrow checker or mutable aliasing pass; moves are tracked per root local, not per field. | Pass values by move or use borrowing builtins. |
| User `Copy`/`Clone` traits | Not allowed as traits. | Composite types always move; use the `clone(x)` built-in for an explicit copy. |
| Implicit numeric conversion | None. | Use `to_int`, `to_float`, `str`, and `parse_int`/`parse_float`; use `format_float` for fixed decimals. |
| String methods | No string methods and no raw/multiline strings. `s[i]` returns a one-character `String` (`""` out of range) and `'a'` is a one-character literal. | Build strings with `+`, `std::string` helpers, or a `std::string` buffer (`buffer_new`/`buffer_push`); measure with `len`. |
| Recursive structs/enums | Rejected. | Redesign as non-recursive composites. |
| Structs/enums with function-typed fields | Fail backend derives. | Store a tag and dispatch with `match`. |
| Compound assignment | None (`+=` rejected). | Write `x = x + 1`. |
| Nested functions, globals | Nested `fn` declarations become local immutable closures. They can capture outer locals, but cannot call themselves and cannot have default parameters. Globals do not exist; shared state uses `Channel<T>` or `std::sync` handles (mutexes, atomics, rwlocks, semaphores, barriers). | Call top-level functions for recursion, and pass values through parameters and channels. |
| Deep type-system features | Default parameters must be trailing, are checked once in an empty scope, and are rejected on generic and nested functions. Overloading works for concrete functions and inherent methods by parameter types, but not for generic functions or trait methods, and overloaded names cannot be used as values. Explicit borrow/lifetime syntax, field-level moves, direct recursive structs, and `match`/loop expressions are still unsupported. `Copy` opt-in via `impl Copy for T` is supported. Tuples, tuple indexing with `.0`, tuple destructuring in `let`, and tuple patterns in `match` are supported. `match` moves its scrutinee instead of cloning it. Closure `fn` declarations and generic function values with explicit type arguments are supported. Explicit generic call arguments (`id::<Int>(x)`) and expression-style `if` are supported. | Use explicit names or single functions when overloads overlap, helper functions for larger branches, explicit `clone`, enums, and the supported forms; see the chapters on ownership, functions, and control flow. |
| Chained comparisons | First comparison yields `Bool`. | Join separate comparisons with `&&`. |
| `Task<T>` equality/clone/capture | `clone(task)` and closure capture are type errors; runtime `Clone` panics, `PartialEq` always false. | Await, time out, or detach tasks once; compare results instead. |
| Thread pool | `std::task` pool jobs are zero-argument `fn() -> Unit` closures with no per-job join handle and no work stealing. | Use `pool_wait` for the whole pool, or `spawn` + `await` when a job needs a typed result. |

## Toolchain limits

- **No incremental front end in `emberc`.** `emberc build` and `emberc run` cache compiled executables and skip `rustc` when generated Rust, compiler version, and `rustc` are unchanged; the front end still runs each time. `emberc test` is not cached. `forge build` also has its own fingerprint cache.
- **Generated Rust is not stable.** Do not depend on `emit-rust` output across versions.
- **Diagnostics are single-span.** The CLI shows `file:line:column`, one source line with a `^` caret, and `= help:` when available; there are no multi-span labels.
- **Multi-file modules** load each canonical file once under the first alias; cycles are rejected.
- **`forge test` compiles each test file with `rustc`** because it uses the real Ember compiler through `emberc test`. Test files need no `main`; they can use the full language.
- **`forge fmt` and `forge doc`** call `emberc fmt` and `emberc doc` and use the real Ember parser. Formatting and docs need no `rustc`.
- **Forge packages** unpack into `.forge/deps/<name>/` on `forge install` and load through `import <name>::<module>`; only one version per package is installed.
- **Forge registry sync** uses system `curl` for HTTP registries (the default hosted registry) and Git for git/local registry directories.
- **Prebuilt archives** exist for Windows x64 and Linux x64; macOS builds from source.
- **`emberc` needs `rustc` 1.85+** at run time even when installed from an archive.

## Pros

- The limits are explicit, so you can pick Ember for programs that fit and avoid surprises.
- Workarounds stay within the language's simple core.
- Loops, conversions, and simple checks are now built in.

## Cons

- Parsing numbers and text uses `parse_int`/`parse_float`, and string hash maps use `std::collections::hashmap_*`; more complex text parsing and string methods still need hand-written helpers.
- `forge test` is slower than an interpreter because every test file is compiled.

## Consistency implications

Every gap above follows from the design priorities in the [Introduction](/docs/book/introduction): a compact surface, inferred borrowing without syntax, and a small compiler. Adding features will change the consistency rules, so treat this list as a snapshot of version 0.1.0.

## Effects

Before starting a project, check this table for features you rely on. Prefer data shapes that avoid recursion and function-typed fields. Use `for`, `loop`, `break`, and `continue` instead of flag variables. Use `assert` and `emberc test` to cover helpers. Check the [Ember overview](/docs/ember/overview) and [Forge overview](/docs/forge/overview) for updates.
