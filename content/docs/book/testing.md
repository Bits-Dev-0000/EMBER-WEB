---
title: "11. Testing with Forge"
description: "Writing test_* functions, running forge test with the real Ember compiler, and using assert."
---

Forge's test runner uses the real Ember compiler. `forge test` calls `emberc test`, which parses, type-checks, and ownership-checks each test file, compiles a small harness, and runs every zero-argument `test_*` function.

## How it works

Create test files under `tests/` in a Forge project:

```console
hello-ember/
  Forge.toml
  src/main.emb
  tests/math.emb
```

```ember
fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn test_add() {
    assert(add(2, 2) == 4)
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

test result: ok. 2 passed; 0 failed
```

- `forge test` finds every `.emb` file under `tests/` (skipping `target/`, `.git/`, and dot-directories) and calls `emberc test` on all of them in one command.
- Each test file is checked as a normal Ember program. It does not need a `main` function; the harness supplies its own.
- Test files can use the full language: imports, structs, enums, traits, generics, arrays, closures, `for`/`loop`/`break`/`continue`, tasks, and channels.
- Zero-argument functions whose names start with `test_` are run. Other functions (and `main`, if present) are not called.
- Each test runs inside a panic catcher. `assert(cond)` panics with `assertion failed`; `assert(cond, "message")` panics with that message.
- Each test prints `test <file>::<name> ... ok` or `test <file>::<name> ... FAILED: <message>`, then Forge prints a summary.
- The exit code is non-zero if any test fails, and also when no tests are found (`no tests found`).
- `forge test` needs `emberc` and `rustc` (it compiles a native test harness). It is slower than an interpreter but runs the real language.

### Test builtins

Two helpers exist for tests and normal programs:

| Builtin | Behaviour |
| --- | --- |
| `assert(cond)` | Panics with `assertion failed` when `cond` is `false`. `cond` must be `Bool`. |
| `assert(cond, message)` | Same, but the panic message is `message` (a `String`). |

`str`, `to_int`, `to_float`, `len`, and `print` are also available in tests because they are normal Ember builtins.

### Running tests without Forge

You can run a test file directly:

```console
$ emberc test tests/math.emb
test tests/math.emb::test_add ... ok
test tests/math.emb::test_len ... ok
```

`emberc test` accepts several files in one call and exits non-zero if any test fails.

## Pros

- Tests use the same compiler, type checker, and ownership rules as the real program.
- No test framework or dependency is needed.
- Full language features are available in tests, including loops, structs, and imports.

## Cons

- Every test file is compiled with `rustc`, so `forge test` is slower than an interpreter-based runner.
- A test crash is reported as a panic message; there is no stack trace mapping back to Ember lines yet.
- Tests run sequentially, one compiled harness per file.

## Consistency implications

Because tests go through `emberc`, a test file with a type or ownership error fails before any test runs. Because the harness catches panics, an `index out of bounds` or `divide by zero` panic in one test is reported as that test's `FAILED` line and does not stop later tests. Because `main` is not called, top-level test logic must live in `test_*` functions.

## Effects

Keep each test small and focused on one `assert`. Use typed functions and explicit return types, as in any Ember code. Run `forge test` after `forge fmt` so test files follow the same style. Use `emberc test file.emb` for a quick run of one file without a Forge project.
