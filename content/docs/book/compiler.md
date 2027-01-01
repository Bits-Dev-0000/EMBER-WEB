---
title: "17. Inside the Compiler"
description: "The lex, parse, import, type, ownership, and code generation pipeline behind emberc."
---

`emberc` is a Rust workspace that lowers Ember source to Rust and then calls `rustc`. This chapter walks the pipeline.

## How it works

```text
source (.emb)
  -> module loader   (imports flattened; aliases prefix declarations)
  -> ember-lexer     tokens
  -> ember-parser    surface AST (ember-ast)
  -> ember-typeck    typed IR (ember-ast::typed), monomorphization
  -> ownership pass  (moves, borrows, loop merging)
  -> codegen         standalone Rust source
  -> rustc           native executable
```

1. **Module loader.** `import` declarations are resolved relative to the importing file. Each canonical file is loaded once under the first alias. Import cycles are rejected. Imported declarations are prefixed with their alias.
2. **Lexer.** Produces tokens. Errors are `error[lex]`. Some lexical errors stop at the first failure.
3. **Parser.** Builds the surface AST. Statements end at newlines or `;`. Trailing tokens on the same line are parse errors unless `}` or end of file. Expressions continue only across lines that end with an operator or open parenthesis. Errors are `error[parse]`.
4. **Type checker.** Collects all function signatures first, then checks bodies. Infers local types, unifies operator operands, resolves methods, monomorphizes generic calls, validates unused generic struct and enum declarations with placeholder types, and lowers to typed IR. Errors are `error[type]` and can be collected in batches.
5. **Ownership pass.** Checks moves, borrows, and initialization through branches and loops. Errors are `error[ownership]` and can be collected in batches.
6. **Code generation.** Emits one Rust source file with an embedded runtime. The generated Rust is not a stable API.
7. **Backend.** Runs `rustc --edition 2021 --crate-name ember_program -O` on the generated source. `rustc` is found through `EMBER_RUSTC`, then `PATH`, then `~/.cargo/bin`. A backend failure reports `error: Rust backend failed:` with `rustc` stderr.

## Diagnostics and exit codes

- `error[phase]: message` followed by `--> file:L:C`, a source line with a `^` caret, and `= help:` when available.
- One source span per diagnostic (no multi-span labels). Imported files and the root file tag diagnostics with their file path.
- Exit codes: `0` success, `1` program/user error, `2` usage error.

## Pros

- The pipeline is easy to follow: each phase has a name that appears in diagnostics.
- Ownership is a separate pass, so type errors are reported before move errors distract you.
- The backend reuses `rustc` for code generation and optimization, keeping the compiler small.

## Cons

- `emberc build` and `emberc run` cache compiled executables by a fingerprint of the generated Rust, compiler version, and `rustc` binary. When the fingerprint matches, `rustc` is skipped; the front end still runs each time. `forge build` adds its own fingerprint cache in front of `emberc`.
- Only one diagnostic span per error; no multi-span labels or secondary notes.
- Unused generic struct and enum declarations are checked with placeholder types and can report errors; unused generic function bodies are not checked until called.
- Generated Rust changes between releases.

## Consistency implications

Because signatures are collected before bodies, recursion and forward references work. Because the module loader flattens files, every import must be acyclic and each file has one identity. Because type checking happens before ownership checking, a program can have type errors that hide move errors until fixed.

## Effects

When you see a diagnostic, fix the named phase first: parse errors hide type errors, and type errors hide ownership errors. Run `emberc check` to stop before code generation. Use `emberc emit-rust` to inspect the lowered output. See the [compiler reference](/docs/ember/compiler) and [emberc CLI appendix](/docs/book/emberc-cli) for details.
