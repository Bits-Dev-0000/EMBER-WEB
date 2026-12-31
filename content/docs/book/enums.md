---
title: "6. Enums and Pattern Matching"
description: "Tagged unions, constructors, match arms, and the current limits of matching."
---

Enums define a type that is one of several variants, each carrying zero or more values. Combined with `match`, they are Ember's tool for tagged data.

## How it works

```ember
enum Shape {
    Circle(Int),
    Rect(Int, Int),
    Empty,
}

fn area(shape: Shape) -> Int {
    var result = 0
    match shape {
        Shape::Circle(r) => {
            result = 3 * r * r
        }
        Shape::Rect(w, h) => {
            result = w * h
        }
        Shape::Empty => { }
        _ => { }
    }
    return result
}

fn main() {
    print(area(Shape::Rect(4, 5)))
    print(area(Shape::Circle(3)))
}
```

- Variants are declared as `Name(Type, ...)` or `Name` for no payload.
- Values are built with the qualified form `Shape::Rect(4, 5)` or `Shape::Empty`.
- Enums can be generic: `enum Opt<T> { Some(T), None }`.
- `Option<T>` (`Some(T)`, `None`) and `Result<T, E>` (`Ok(T)`, `Err(E)`) are built-in enums; you can use them without declaring them. A user enum with the same name takes precedence.
- Methods can be declared with `impl Shape { ... }`, or `impl Trait for Shape { ... }`.
- `match` is a statement. Arms are `pattern => { ... }`. Patterns are enum variant patterns (with bindings), plain bindings, and `_`.

### Matching rules

- `match` clones the scrutinee, so matching does not move the value.
- Missing variants give a `warning[type]: non-exhaustive \`match\`: missing ...` unless a `_` or binding arm is present. Unreachable arms (after a catch-all, or a duplicate variant arm) also give warnings. Exhaustiveness is a warning, not an error.
- An unqualified variant name resolves to the first enum that declares it.
- Arms are checked in order; the first matching pattern wins.
- There is no `if let`, no `let ... else`, no literal patterns, and no match guards.

### Limits

- Enums cannot be recursive (directly or through another composite).
- Enums with function-typed fields fail code generation for the same derive reason as structs.
- Nullary variants are used as values; variant construction is not a first-class function.

## Pros

- Tagged unions express alternatives without inheritance or virtual dispatch.
- Pattern matching extracts payloads with readable names.
- Since matching clones the scrutinee, you can inspect a value and still move or return it later.

## Cons

- Missing arms are only a warning and do nothing at run time. Keep a `_ => { }` arm or cover every variant, and test every variant.
- Every match clones the value, which costs more for enums that hold `String` or array payloads.
- Unqualified variant names can collide across enums and resolve silently to the first declaration.

## Consistency implications

Because enums are non-`Copy` when they hold non-`Copy` payloads, passing an enum to `match` does not move it but does clone it. Returning an enum moves it to the caller. Because `impl` blocks can target enums, trait-based operator overloading and methods work the same way as for structs.

## Effects

Use enums for small closed sets of alternatives and always handle the default case. Use the built-in `Option<T>` and `Result<T, E>` for optional and fallible values, and prefer qualified `Enum::Variant` names to avoid collisions. Avoid function-typed payloads; store an index or tag and dispatch with `match` instead.
