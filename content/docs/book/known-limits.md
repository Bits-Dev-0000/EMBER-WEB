---
title: "Appendix G: Known Limits and Roadmap"
description: "Current language and toolchain gaps, workarounds, and where changes are most likely."
---

Ember 0.1.0 and Forge 0.1.0 are early releases. This appendix lists what the current implementation does not support, with the workaround for each.

## Language limits

| Missing feature | Current behaviour | Workaround |
| --- | --- | --- |
| Standard library | Ten embedded `std::` modules (`fs`, `io`, `collections`, `string`, `net`, `time`, `process`, `env`, `sync`, `error`); no visibility keywords and no open-file/buffered-I/O handle types. `Map`/`Set` are ordered arrays with linear search; `std::sync` shares `Int`/`Bool` handles; `std::net` is blocking only. | Use the `std::` modules for common tasks and write helpers in your own files for anything missing. |
| I/O builtins | No input, file, or exit builtins. | Use `print`/`print_debug` for output. Programs end by returning from `main` or by panicking. |
| `Result` / `panic!` / `?` | `Option<T>` and `Result<T, E>` are built-in enums and `std::error` adds an `Error` value plus `Result` helpers, but there is no `?` propagation or `panic!` builtin. | Return `Option`/`Result` and `match` on them, or use sentinel values or `Bool` flags; guard indexing. |
| `HashMap`, tuples | Not in the type system. | Use parallel arrays or structs; return through structs. |
| `for`-else, range step, iterators | `for` supports only `a..b` ranges (end excluded) and arrays. | Use `while` with a manual index for other patterns. |
| `if let`, `let ... else` | Not parsed. | Use `match` or nested `if`. |
| `match` exhaustiveness error | Missing variants and unreachable arms give warnings (`emberc check`); unmatched values do nothing at run time. | Cover every variant or add a `_ => { }` arm. |
| `async`/`await` syntax | Only `spawn`/`await` builtins. | Use tasks and channels. |
| Channel `select` / timeout / try_recv | Only blocking `recv`, `send`, `close`. | Use a known number of messages; close the channel when done. |
| `String` parsing to numbers | `str`, `to_int`, and `to_float` convert numbers to text and between `Int` and `Float`, but no `String` -> number conversion. | Write a small parser with `len` and indexing workarounds. |
| Trait objects, generic impls, generic methods | Not supported. | Use concrete types and inherent methods. |
| Trait bound dispatch | Bounds are checked at generic call sites and trait impl signatures/missing methods are validated, but generic bodies cannot call trait methods through a bound. | Use concrete types or inherent methods inside generic bodies. |
| Macros, `unsafe`, attributes | Not supported. | Write plain functions. |
| Explicit borrow/lifetime syntax | No `&`; borrows are inferred and there is no full borrow checker or mutable aliasing pass; moves are tracked per root local, not per field. | Pass values by move or use borrowing builtins. |
| User `Copy`/`Clone` traits | Not allowed as traits. | Composite types always move; use the `clone(x)` built-in for an explicit copy. |
| Implicit numeric conversion | None. | Use `to_int`, `to_float`, and `str`. |
| String indexing/methods | None; no char literals, no raw/multiline strings. | Build strings with `+`, measure with `len`, inspect by loop over copies. |
| Recursive structs/enums | Rejected. | Redesign as non-recursive composites. |
| Structs/enums with function-typed fields | Fail backend derives. | Store a tag and dispatch with `match`. |
| Compound assignment | None (`+=` rejected). | Write `x = x + 1`. |
| Nested functions, globals, mutexes, atomics | Not supported. | Pass values through parameters and channels. |
| Hex/underscore/exponent numeric literals | Lex errors. | Use plain decimal digits. |
| Chained comparisons | First comparison yields `Bool`. | Join separate comparisons with `&&`. |
| `Task<T>` equality/clone | `Clone` panics, `PartialEq` always false. | Await tasks once; compare results instead. |

## Toolchain limits

- **No incremental compilation in `emberc`.** Every `emberc build` invokes `rustc` from scratch; `forge build` adds a fingerprint cache.
- **Generated Rust is not stable.** Do not depend on `emit-rust` output across versions.
- **Diagnostics are single-span.** The CLI shows `file:line:column`, one source line with a `^` caret, and `= help:` when available; there are no multi-span labels.
- **Multi-file modules** load each canonical file once under the first alias; cycles are rejected.
- **`forge test` compiles each test file with `rustc`** because it uses the real Ember compiler through `emberc test`. Test files need no `main`; they can use the full language.
- **`forge fmt` and `forge doc`** call `emberc fmt` and `emberc doc` and use the real Ember parser. Formatting and docs need no `rustc`.
- **Forge packages** are registry payloads only; dependency payloads are not compiled or linked, and only one version per package is installed.
- **Forge registry sync** needs Git.
- **Prebuilt archives** exist for Windows x64 and Linux x64; macOS builds from source.
- **`emberc` needs `rustc` 1.85+** at run time even when installed from an archive.

## Pros

- The limits are explicit, so you can pick Ember for programs that fit and avoid surprises.
- Workarounds stay within the language's simple core.
- Loops, conversions, and simple checks are now built in.

## Cons

- Many everyday tasks (parsing text, error handling, hash maps, string methods) still need hand-written helpers.
- `forge test` is slower than an interpreter because every test file is compiled.

## Consistency implications

Every gap above follows from the design priorities in the [Introduction](/docs/book/introduction): a compact surface, inferred borrowing without syntax, and a small compiler. Adding features will change the consistency rules, so treat this list as a snapshot of version 0.1.0.

## Effects

Before starting a project, check this table for features you rely on. Prefer data shapes that avoid recursion and function-typed fields. Use `for`, `loop`, `break`, and `continue` instead of flag variables. Use `assert` and `emberc test` to cover helpers. Check the [Ember overview](/docs/ember/overview) and [Forge overview](/docs/forge/overview) for updates.
