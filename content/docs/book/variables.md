---
title: "3.1 Variables and Mutability"
description: "let and var bindings, shadowing, mutability, and the move rules attached to names."
---

Bindings connect names to values. Ember has two binding forms: `let` for immutable names and `var` for mutable names.

## How it works

```ember
fn main() {
    let answer = 42
    var count = 0
    count = count + 1
    print(answer)
    print(count)
}
```

- `let x = value` creates an immutable binding.
- `var x = value` creates a mutable binding. Only `var` bindings may be assigned with `=`, including through fields (`s.f = v`) and array elements (`arr[i] = v`).
- The type is inferred from the initializer unless you write one: `let x: Int = 1`.
- A binding may be shadowed by a later `let` or `var` in the same scope with a new value of any type.
- There is no compound assignment (`+=`, `-=`, etc.) and no destructuring. Write `count = count + 1`.

## Assignment and ownership

Assignment to a binding follows the same move rules as function arguments:

- Assigning a `Copy` value copies it.
- Assigning a non-`Copy` value (a `String`, array, struct, enum, task, or channel) moves it. The source name is unusable afterwards unless it is assigned a new value or the flow analysis proves the old value is dead.
- Reading a field or array element borrows the base. Writing through the base requires the root binding to be a mutable, non-captured local `var`.

```ember
fn main() {
    var name = "Ember"
    let other = name
    // print(name)  // error[ownership]: use of moved value
    print(other)

    var xs: [Int] = [1, 2]
    push(xs, 3)
    print(len(xs))
}
```

## Loops and merging

A `while` loop is checked flow-sensitively. A value moved inside the loop is considered moved on every path that reaches the next iteration, so code that legitimately reassigns before reuse must put the assignment on every path that continues the loop. This is the price of allowing mutation without explicit borrow syntax.

## Pros

- Immutable by default (`let`) makes intent clear; mutation is opt-in through `var`.
- Type inference keeps local declarations short.
- Shadowing lets you reuse a name with a new type or new value without mutating the old binding.

## Cons

- No compound assignment means counters and accumulators are verbose.
- No destructuring means swapping or unpacking values needs temporary bindings.
- Moves on assignment can surprise newcomers coming from languages that copy everything.

## Consistency implications

Mutability is a property of the binding, not the type. A struct field can be assigned only through a `var` root. Closures capture non-`Copy` values by clone and reject assignment to captured bindings. `push(xs, x)` requires `xs` to be a mutable, non-captured local `var`.

## Effects

Design functions to return new values rather than mutate inputs when possible. Keep `var` bindings local and short-lived so that move errors stay easy to trace. When a value crosses a `while` loop, decide before the loop whether to reassign it, move it once after the loop, or keep it `Copy`.
