---
title: "11. Testing with Forge"
description: "Writing test_* functions, running forge test, and the built-in evaluator subset."
---

Forge has a built-in test runner. It does not call `emberc`; it evaluates a subset of Ember directly.

## How it works

Create test files under `tests/` in a Forge project:

```console
hello-ember/
  Forge.toml
  src/main.emb
  tests/math.emb
```

```ember
fn test_add() {
    assert(2 + 2 == 4)
    assert(1 + 1 == 2, "one plus one")
}

fn test_len() {
    assert(len("hello") == 5)
}
```

Run the tests:

```console
$ forge test
test tests/math.emb::test_add ... ok
test tests/math.emb::test_len ... ok
```

After the per-test lines, Forge prints a summary line for the run.

- `forge test` parses `tests/**/*.emb` directly as separate files. Ember `import` statements are not processed by the test runner.
- It collects zero-argument functions whose names start with `test_`.
- Each test prints `test <file>::<name> ... ok` or `test <file>::<name> ... FAILED`, then a summary.
- The exit code is non-zero if any test fails, and also when no tests are found (`no tests found`).

### The evaluator subset

`forge test`, `forge fmt`, and `forge doc` share a small self-contained evaluator/parser in `forge-build`. It supports:

- Top-level `fn` declarations and `let` bindings
- Assignment and `var`
- `if`/`else` and `while`
- `return`
- Dynamic value types
- Builtins: `print`, `assert(cond)` or `assert(cond, message)`, `len(string)`, `str(value)`

Evaluation is limited to **2,000,000 steps**. A test that loops longer than that fails instead of hanging.

### What is not supported

Test files written for `forge test` cannot use the full Ember language: imports, structs, enums, traits, generics, closures, arrays, tasks, and channels are outside the evaluator subset. Test pure functions over Int, Float, Bool, and String.

## Pros

- Tests need no separate framework or dependency.
- The step limit prevents accidental infinite loops from freezing the run.
- `test_*` discovery is simple and predictable.

## Cons

- The evaluator is a subset, so most of the language cannot be unit-tested through `forge test`.
- Imports are not processed, so tests cannot call code from `src/` unless the logic is copied into the test file.
- `assert` and `str` exist in the evaluator but are not Ember builtins, so a test file is not a normal Ember program.

## Consistency implications

Because `forge test` does not call `emberc`, a test file with syntax errors in the evaluator subset fails even if `emberc` would accept it, and a valid Ember file using structs or imports cannot be run by `forge test`. Keep test logic small and pure. To test full programs, run them with `emberc run` or `forge run` and compare output.

## Effects

Write tests for pure helper functions and string/integer logic. Keep them free of imports and composite types. Use `emberc check` and `forge build` to validate the rest of the project, and run example programs to check end-to-end behaviour.
