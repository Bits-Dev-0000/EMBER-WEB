---
title: "3.4 Control Flow"
description: "if/else, while, and match statements, plus what Ember deliberately leaves out."
---

Ember has three control-flow constructs: `if`/`else`, `while`, and `match`. All three are statements, not expressions.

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

`while` is the only loop construct. Ember has no `for`, no `loop`, and no `break` or `continue`. To stop early, change the condition variable.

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
- There is no exhaustiveness check. An unmatched value does nothing.
- An unqualified variant name resolves to the first enum that declares it.
- There is no `if let` and no `let ... else`.

## What Ember leaves out

- No `for` loops, no iterator protocol, no ranges.
- No `loop`, `break`, or `continue`.
- No `match` as an expression, no literal patterns, no guards, no exhaustiveness check.
- No chained comparisons (`a < b < c`).

## Pros

- The set of control flow constructs is small and easy to reason about.
- `match` clones the scrutinee, so you can inspect an enum and keep using it afterwards.
- Conditions are plain `Bool` expressions with short-circuit `&&` and `||`.

## Cons

- Counters and early exits need manual flags and condition updates.
- Unmatched `match` arms silently do nothing, so missing an arm is a runtime logic bug, not a compile error.
- No expression-style conditionals means `let x = if ...` is invalid; use a helper function or `var` with assignments.

## Consistency implications

Because control flow is statement-only, functions are the main way to compute a value from a branch. Because `match` clones the scrutinee, matching on a non-`Copy` enum (including one with `String` or array fields) grows the clone cost. Because `while` loops merge move state, any non-`Copy` value moved inside the loop must be reassigned before the next iteration if it is used again.

## Effects

Write loops with an explicit index and condition. Use `match` for enum dispatch and include a `_ => { }` arm as a reminder that no exhaustiveness is enforced. Refactor repeated branching into small functions that return a value.
