---
title: "3.4 Control Flow"
description: "if/else, while, loop, for, break, continue, and match statements."
---

Ember has these control-flow constructs: `if`/`else`, `while`, `loop`, `for`, and `match`. All of them are statements, not expressions.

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
- Matching clones the scrutinee, so matching does not move the value.
- `emberc check` prints `warning[type]: non-exhaustive \`match\`: missing ...` when an enum variant has no arm and there is no wildcard or binding arm. Duplicate variant arms and arms after a catch-all arm print `warning[type]: unreachable match arm`. The program still compiles, and an unmatched value does nothing at run time.
- An unqualified variant name resolves to the first enum that declares it.
- There is no `if let` and no `let ... else`.

## What Ember leaves out

- No `for`-else, no range step, no iterator protocol beyond arrays and `a..b` ranges.
- No `match` as an expression, no literal patterns, no guards, and no exhaustiveness error (only a warning).
- No chained comparisons (`a < b < c`).

## Pros

- Loops cover the common cases without iterator traits: count with `a..b`, walk an array with `for x in xs`, stop early with `break` and `continue`.
- `match` clones the scrutinee, so you can inspect an enum and keep using it afterwards.
- Conditions are plain `Bool` expressions with short-circuit `&&` and `||`.

## Cons

- A missing `match` arm is only a warning; it silently does nothing at run time.
- No expression-style conditionals means `let x = if ...` is invalid; use a helper function or `var` with assignments.
- Loop variables are immutable; use a `var` outside the loop to accumulate a value.

## Consistency implications

Because control flow is statement-only, functions are the main way to compute a value from a branch. Because `match` clones the scrutinee, matching on a non-`Copy` enum (including one with `String` or array fields) grows the clone cost. Because loops merge move state, any non-`Copy` value moved inside a loop must be reassigned before the next iteration if it is used again.

## Effects

Use `for i in 0..n` for fixed counts and `for x in xs` to walk arrays. Use `break` for early exit and `continue` to skip one item. Add a `_ => { }` arm or cover every variant to avoid the non-exhaustive `match` warning. Refactor repeated branching into small functions that return a value.
