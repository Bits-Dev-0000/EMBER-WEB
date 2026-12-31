---
title: "3.3 Functions and Comments"
description: "Function declarations, return values, statement separation, and comments."
---

Functions are the only top-level executable units besides `impl` methods. Ember does not have nested function declarations.

## How it works

```ember
// A line comment
fn add(a: Int, b: Int) -> Int {
    return a + b
}

/* A block comment. Blocks do not nest. */
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn noop() {
    // No return type means Unit.
    return
}

fn main() {
    print(add(2, 3))
    print(greet("Ember"))
}
```

- `fn name(params) -> Type { ... }` declares a function. Omitting `-> Type` or writing `-> Unit` means the function returns `Unit`.
- Parameter types and return types are always explicit. Generic functions add type parameters: `fn id<T>(x: T) -> T { return x }`.
- All function signatures in a file are collected before bodies are checked, so recursion and forward references work.
- `return expr` returns a value. `return` alone returns `Unit`. A `return` at the end of a line with nothing after it is a bare return.
- A function that reaches the end of its body without returning is valid when its return type is `Unit`.

### Statement separation

Statements end at a newline or `;`. A trailing token on the same line after a statement is a parse error unless it is `}` or end of file. Expressions continue across lines only when a line ends with an operator or an open parenthesis. A continuation line that *starts* with an operator is not joined to the previous line.

```ember
fn main() {
    let total = 1 + 2 +
        3
    print(total)   // 6
}
```

### Comments

Line comments start with `//`. Block comments use `/* ... */` and do not nest. `///` doc comments attach to functions and are used by `forge doc` to generate `target/doc/index.md`.

## Pros

- Signatures are collected first, so mutual recursion and top-down reading both work.
- Explicit types make the function boundary a clear contract.
- Functions with no return value are written naturally with no `-> Unit` noise.

## Cons

- No default parameters, no overloading, no nested functions, and no closures as function declarations (closures exist as expression values only).
- Generic functions cannot be passed as values and do not take explicit type arguments at the call site; inference supplies them.
- The line-continuation rules are strict, so long expressions need a trailing operator on the previous line.

## Consistency implications

Because functions take parameters by value, passing a non-`Copy` value moves it into the function. `print`, `print_debug`, `len`, `push`, `send`, and `recv` borrow their arguments according to their own rules. Return values are owned by the caller. Functions without a return type implicitly return `Unit`, and `Unit` cannot be passed to `print`.

## Effects

Write small functions with explicit types. Put operators at the end of a line when breaking expressions. Use `///` on public helpers so `forge doc` can collect them. Remember that multi-file calls use `alias::function(...)` after an import.
