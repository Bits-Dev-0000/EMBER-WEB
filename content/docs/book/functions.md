---
title: "3.3 Functions and Comments"
description: "Function declarations, return values, statement separation, and comments."
---

Functions are the main top-level executable units besides `impl` methods. Ember also has nested `fn` declarations inside blocks and closures as expression values.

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

### Default parameters, overloading, and nested functions

```ember
fn greet(name: String, greeting: String = "Hello") -> String {
    return greeting + ", " + name
}

fn describe(x: Int) -> String { return "int" }
fn describe(x: String) -> String { return "text" }

fn make_adder(n: Int) -> fn(Int) -> Int {
    fn inner(x: Int) -> Int {
        return x + n
    }
    return inner
}

fn main() {
    print(greet("Ember"))      // Hello, Ember
    print(describe(1))         // int
    print(describe("a"))       // text
    let add3 = make_adder(3)
    print(add3(4))             // 7
}
```

- Default parameter values use `name: Type = expr`. Only trailing parameters may have defaults. Defaults are checked once in an empty scope, so they cannot see caller locals or earlier parameters. Defaults work on functions and inherent methods, not on generic functions or nested functions.
- Concrete top-level functions and inherent methods can be overloaded by parameter types. A call picks the unique overload that matches the argument count (including defaults) and types. Ambiguous calls, duplicate signatures, and using an overloaded name as a value are errors. `main` and generic functions cannot be overloaded.
- A `fn` declaration inside a block becomes an immutable local binding holding a closure. It can capture outer locals and defaults to returning `Unit` unless `-> Ret` is written. It cannot call itself (recursion is reported as `undefined function`). The formatter prints it in the lowered form `let inner = |x: Int| -> Int { ... }`.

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

- Generic functions can be used as values only with explicit type arguments (`id::<Int>`); overloaded functions cannot be used as values. Type arguments are inferred at the call site, or written explicitly with `::<...>` (`id::<Int>(7)`, `pair::<Int, String>(a, b)`).
- Nested functions are non-recursive closures, not hoisted declarations. Recursion needs a top-level function.
- The line-continuation rules are strict, so long expressions need a trailing operator on the previous line.

## Consistency implications

Because functions take parameters by value, passing a non-`Copy` value moves it into the function. `print`, `print_debug`, `len`, `push`, `send`, and `recv` borrow their arguments according to their own rules. Return values are owned by the caller. Functions without a return type implicitly return `Unit`, and `Unit` cannot be passed to `print`.

## Effects

Write small functions with explicit types. Use trailing defaults for optional arguments and overloads when argument types differ clearly; avoid overload sets that can overlap through defaults. Use `fn(x: Int) -> Int { ... }` when a closure reads more naturally with `fn`, and `id::<Int>` when a generic helper is passed to a higher-order function. Put operators at the end of a line when breaking expressions. Use `///` on public helpers so `forge doc` can collect them. Remember that multi-file calls use `alias::function(...)` after an import.
