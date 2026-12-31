---
title: "9. Generics"
description: "Generic structs, enums, and functions, monomorphization, and checked trait bounds."
---

Generics let one declaration work for several concrete types. Ember implements them by monomorphization: each concrete use produces its own specialized code.

## How it works

```ember
struct Box<T> {
    value: T,
}

enum Opt<T> {
    Some(T),
    None,
}

fn id<T>(x: T) -> T {
    return x
}

fn first<T>(items: [T]) -> T {
    return items[0]
}

fn main() {
    let number = Box { value: 7 }
    print(number.value)
    let word = Box { value: "text" }
    print(word.value)

    print(id(42))
    print(id("same"))
    let xs: [Int] = [5, 6]
    print(first(xs))
}
```

- Type parameters are written in angle brackets: `struct Box<T>`, `enum Opt<T>`, `fn id<T>(x: T) -> T`.
- Type arguments are **inferred at the call site** for functions and at construction for composites. There is no explicit turbofish syntax.
- Each concrete instantiation is monomorphized to its own generated type or function.

### Trait bounds

Bounds can be written on generic declarations, for example `fn show_it<T: Show>(x: T) -> String`. Bound names are validated against declared traits and the built-in operator traits (`Add`, `Sub`, `Mul`, `Div`, `Rem`, `Eq`, `Ord`); an unknown name reports `unknown trait ... in bound for ...`.

When a generic function is called, every concrete type argument must have an `impl Trait for Type`, or the call reports `type ... does not implement trait ... (required by bound ...)` with a help line. The body is still checked with the generic type treated as opaque: bounds do not enable trait method calls inside the generic body. A conflicting impl (the same trait implemented twice for one type) is reported as `conflicting trait implementation`.

### Placeholder validation

Generic declarations are type-checked even when never used, with type parameters represented by a placeholder (`Int`). This catches syntax and obvious type errors early, but also means a generic body is validated against placeholder assumptions.

### Limits

- Generic functions cannot be used as values (no passing `id` as a function pointer).
- There are no generic methods and no generic `impl` blocks; type parameters are on the struct, enum, or free function.
- No trait objects, no associated types, no const generics, no specialization.
- Bounds are checked at call sites only; there is no dispatch through a bound inside the generic body.

## Pros

- Generic containers like `Box<T>` and `Opt<T>` work without runtime overhead.
- Inference removes most annotation noise.
- Monomorphization produces concrete Rust types that the backend can compile reliably.

## Cons

- Unused generic declarations still need to pass checking against placeholder types.
- Bounds constrain call sites but do not let the generic body call trait methods through them.
- Generic functions cannot be stored in variables or passed to higher-order functions; wrap them in a closure or a concrete function instead.

## Consistency implications

Because generics are erased by monomorphization, code size grows with each distinct instantiation. Because trait bounds are only checked at call sites, generic code cannot call trait methods through a bound; use concrete types or inherent methods on the generic type where the compiler can see them. The placeholder validation means a generic body that only makes sense for one concrete type will fail even if that type is the only call site.

## Effects

Use generics for small reusable containers and identity/selection helpers. Keep generic bodies simple and type-agnostic. Put trait bounds on generic functions so missing trait impls fail at the call site, and still validate generic code with at least one concrete use in a test or example.
