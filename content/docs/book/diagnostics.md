---
title: "Appendix D: Diagnostics Reference"
description: "Diagnostic format, phases, spans, and exit codes."
---

All compiler diagnostics share one format, one phase name, and one source span.

## Format

```console
error[type]: mismatched types: expected `Int`, found `String`
  --> src/main.emb:7:15
  |
7 |     let x: Int = "text"
  |                  ^
  = help: change the value or the type annotation
```

- The bracket names the phase that produced the diagnostic.
- The location line names `file:line:column`, both numbers 1-based. Imported files and the root file tag their diagnostics with the file path.
- The CLI shows the source line and a `^` caret under the span, and prints a `= help:` suggestion when the compiler has one.
- One span per diagnostic: there are no multi-span labels.
- Plain `Display` of `Diagnostic` prints the message, location, and help line without the snippet; the CLI adds the snippet when it can read the file.

## Phases

| Phase | Produced by | Stops at first error? |
| --- | --- | --- |
| `lex` | Lexer | Yes |
| `parse` | Parser | Yes |
| `import` | Module loader | Yes |
| `type` | Type checker | No, collects multiple |
| `ownership` | Ownership checker | No, collects multiple |

Ownership checking runs only when type checking succeeds, so type errors can hide ownership errors until the type errors are fixed. Parse errors prevent type checking, so fix syntax first.

## Backend failures

If `rustc` rejects the generated Rust or fails to run, the compiler reports:

```console
error: Rust backend failed:
<rustc stderr>
```

This is a compiler or environment problem, not a source diagnostic. Common causes are a missing `rustc` on `PATH` and `~/.cargo/bin`, or a toolchain older than 1.85.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success |
| `1` | Program or user error (compile errors, failed check, child program error for `run`) |
| `2` | Usage error (unknown command, missing file argument, bad flags) |

## Colour

Colour is controlled by the terminal and environment: `EMBER_COLOR` forces colour on or off, `NO_COLOR` disables it, and interactive terminals get colour by default.

## Pros

- The phase name tells you where the problem is in the pipeline.
- Multiple errors within the type checker or within the ownership checker are reported in one run, reducing edit-compile cycles.
- Exit codes are simple enough for scripts to branch on.

## Cons

- One span per error makes two-place errors (mismatched types, moves) point at one side only; there are no multi-span labels.
- The snippet shows only the single line of the span.

## Consistency implications

Because early phases stop on the first error, a file can only show one lex, parse, or import error per run. Because type errors stop ownership checking and code generation, you never see backend noise for a program with type errors. Because `emberc run` returns the child's exit code, a program that exits non-zero looks like a compiler failure unless you check the output.

## Effects

Fix lex, parse, and import errors first. Then expect batches of type errors, then ownership errors. For scripted checks, test for exit code 0 exactly. If you see `Rust backend failed`, verify `rustc --version` and consider setting `EMBER_RUSTC`.
