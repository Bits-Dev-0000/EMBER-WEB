---
title: "3.4 Control Flow"
description: "if/else, while, loop, for, break, continue, and match statements."
---

Ember has these control-flow constructs: `if`/`else`, `while`, `loop`, `for`, and `match`. `if`/`else` works both as a statement and as an expression; the loop and `match` forms are statements.

## How it works

### if / else

```ember
fn classify(n: Int) -> String {
    if n < 0 {
        return "negative"
    } else if n == 0 {
        return "zero"
    } else {
        return "positive"
    }
}
```

The condition must be a `Bool`. The `else` keyword may appear on a later line than the closing brace of the `if` block. Blocks need braces; there is no single-statement form.

### Expression-style if

When `if` appears where a value is expected, it is an expression. Each branch is a block whose final unassigned expression is the branch value.

```ember
fn label(n: Int) -> String {
    let text = if n < 0 {
        "negative"
    } else if n == 0 {
        "zero"
    } else {
        "positive"
    }
    return text
}

fn main() {
    let ok = true
    let total = if ok {
        let base = 10
        base + 5
    } else {
        0
    }
    print(total)              // 15
}
```

- Both branches must have the same type. A mismatch is a type error (`mismatched types in \`if\` branches`).
- A branch with no final expression has type `Unit`, so `let x = if flag { 1 }` is an error (expected `Int`, found `Unit`). Add an `else` branch for a value.
- `else if` chains are supported, and the result can be used anywhere an expression is allowed (bindings, arguments, return values, nested expression `if`).
- Expression `if` is not a loop or `match` expression.

### while

```ember
fn main() {
    var i = 0
    while i < 5 {
        print(i)
        i = i + 1
    }
}
```

`while` repeats while its condition is `true`.

### for

```ember
fn main() {
    for i in 0..3 {
        print(i)              // 0, 1, 2
    }
    for x in [10, 20] {
        print(x)              // 10, 20
    }
}
```

- `for name in start..end { ... }` runs with `name: Int` from `start` to `end - 1`. The end value is excluded. Both bounds must be `Int`.
- `for name in array { ... }` visits every element once. The array is borrowed, so it stays usable after the loop. Each element is cloned for the loop variable.
- The loop variable is immutable and gets a fresh value on each iteration.
- `in` is a contextual word, not a reserved keyword.

### loop, break, and continue

```ember
fn first_even(xs: [Int]) -> Int {
    for x in xs {
        if x % 2 != 0 {
            continue
        }
        return x
    }
    return -1
}

fn countdown(n: Int) -> Int {
    var m = n
    var count = 0
    loop {
        if m <= 0 {
            break
        }
        m = m - 1
        count = count + 1
    }
    return count
}
```

- `loop { ... }` repeats until `break` or `return`.
- `break` leaves the nearest `while`, `loop`, or `for`. `continue` starts the next iteration of the nearest loop.
- Using `break` or `continue` outside a loop is a type error.
- A `loop` with no `break` and a `return` inside its body counts as returning.

### match

```ember
enum Shape {
    Circle(Int),
    Rect(Int, Int),
    Empty,
}

fn main() {
    let shape = Shape::Rect(3, 4)
    match shape {
        Shape::Circle(r) => {
            print("circle")
            print(r)
        }
        Shape::Rect(w, h) => {
            print("rectangle")
            print(w * h)
        }
        Shape::Empty => { }
    }
}
```

- `match` is a statement. Each arm is `pattern => { ... }`.
- Patterns support enum variant patterns (with nested bindings), plain bindings, and the wildcard `_`.
- Matching moves the scrutinee, so matching consumes a non-`Copy` value.
- A missing enum variant with no wildcard or binding arm is a compile error (`non-exhaustive \`match\`: missing ...`). Duplicate variant arms and arms after a catch-all arm print `warning[type]: unreachable match arm`.
- An unqualified variant name resolves to the first enum that declares it.
- There is no `if let` and no `let ... else`.

## What Ember leaves out

- No `for`-else, no range step, no iterator protocol beyond arrays and `a..b` ranges.
- No `while`, `loop`, `for`, or `match` as expressions, no literal patterns, and no guards; missing enum variants are compile errors.
- No chained comparisons (`a < b < c`).

## Pros

- Loops cover the common cases without iterator traits: count with `a..b`, walk an array with `for x in xs`, stop early with `break` and `continue`.
- `match` moves the scrutinee, so inspecting a non-`Copy` enum consumes it; clone it first if you need it afterwards.
- Conditions are plain `Bool` expressions with short-circuit `&&` and `||`.

## Cons

- A missing `match` arm is a compile error; unreachable arms are warnings.
- Statement `if` blocks do not produce values; use expression-style `if` when you need a branch value, and keep both branches the same type.
- Loop variables are immutable; use a `var` outside the loop to accumulate a value.

## Consistency implications

Because loops and `match` are statement-only, expression-style `if` is the way to compute a simple branch value in place; for larger branches, helper functions still keep code readable. Because expression `if` checks both branches against the same type, a missing `else` forces `Unit`. Because `match` moves the scrutinee, matching on a non-`Copy` value consumes it; clone it first if you need it afterwards. Because loops merge move state, any non-`Copy` value moved inside a loop must be reassigned before the next iteration if it is used again.

## Effects

Use `for i in 0..n` for fixed counts and `for x in xs` to walk arrays. Use expression-style `if` for small conditional values and `if` statements for side effects. Use `break` for early exit and `continue` to skip one item. Add a `_ => { }` arm or cover every variant to avoid the non-exhaustive `match` error. Refactor repeated branching into small functions that return a value.
