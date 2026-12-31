---
title: "Appendix G: Known Limits and Roadmap"
description: "Current language and toolchain gaps, workarounds, and where changes are most likely."
---

Ember 0.1.0 and Forge 0.1.0 are early releases. This appendix lists what the current implementation does not support, with the workaround for each.

## Language limits

| Missing feature | Current behaviour | Workaround |
| --- | --- | --- |
| Standard library | No stdlib modules and no visibility keywords. | Write helpers in your own files and import them. |
| I/O builtins | No input, file, or exit builtins. | Use `print`/`print_debug` for output. Programs end by returning from `main` or by panicking. |
| `Result` / `panic!` / `?` | No error type or propagation syntax. | Return sentinel values or `Bool` flags; guard indexing. |
| `HashMap`, tuples | Not in the type system. | Use parallel arrays or structs; return through structs. |
| `for`-else, range step, iterators | `for` supports only `a..b` ranges (end excluded) and arrays. | Use `while` with a manual index for other patterns. |
| `if let`, `let ... else` | Not parsed. | Use `match` or nested `if`. |
| `match` exhaustiveness error | Missing variants give a warning (`emberc check`); unmatched values do nothing at run time. | Cover every variant or add a `_ => { }` arm. |
| `async`/`await` syntax | Only `spawn`/`await` builtins. | Use tasks and channels. |
| Channel `select` / timeout / try_recv | Only blocking `recv`, `send`, `close`. | Use a known number of messages; close the channel when done. |
| `String` parsing to numbers | `str`, `to_int`, and `to_float` convert numbers to text and between `Int` and `Float`, but no `String` -> number conversion. | Write a small parser with `len` and indexing workarounds. |
| Trait objects, generic impls, generic methods | Not supported. | Use concrete types and inherent methods. |
| Trait bounds | Parsed but not enforced; impl completeness unchecked. | Test trait implementations; keep bounds for documentation only. |
| Macros, `unsafe`, attributes | Not supported. | Write plain functions. |
| Explicit borrow/lifetime syntax | No `&`; borrows are inferred. | Pass values by move or use borrowing builtins. |
| User `Copy`/`Clone` | Not allowed. | Composite types always move; rebuild values from fields. |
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
- **Diagnostics are minimal.** One span, no snippet, no caret, no filename on import errors.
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
