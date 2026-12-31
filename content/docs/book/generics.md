---
title: "9. Generics"
description: "Generic structs, enums, and functions, monomorphization, and parsed-only trait bounds."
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

Bounds can be written on generic declarations, for example `fn show_it<T: Show>(x: T) -> String`, but they are **parsed only and not enforced**. The body is checked with the generic type treated as opaque except for operations that are universally available. A missing trait implementation is not reported at the call site.

### Placeholder validation

Generic declarations are type-checked even when never used, with type parameters represented by a placeholder (`Int`). This catches syntax and obvious type errors early, but also means a generic body is validated against placeholder assumptions.

### Limits

- Generic functions cannot be used as values (no passing `id` as a function pointer).
- There are no generic methods and no generic `impl` blocks; type parameters are on the struct, enum, or free function.
- No trait objects, no associated types, no const generics, no specialization.
- Bounds do not change what the body can do; there is no dispatch through a bound.

## Pros

- Generic containers like `Box<T>` and `Opt<T>` work without runtime overhead.
- Inference removes most annotation noise.
- Monomorphization produces concrete Rust types that the backend can compile reliably.

## Cons

- Unused generic declarations still need to pass checking against placeholder types.
- Bounds give a false sense of constraint because they are not enforced.
- Generic functions cannot be stored in variables or passed to higher-order functions; wrap them in a closure or a concrete function instead.

## Consistency implications

Because generics are erased by monomorphization, code size grows with each distinct instantiation. Because trait bounds are ignored, generic code cannot call trait methods through a bound; use concrete types or inherent methods on the generic type where the compiler can see them. The placeholder validation means a generic body that only makes sense for one concrete type will fail even if that type is the only call site.

## Effects

Use generics for small reusable containers and identity/selection helpers. Keep generic bodies simple and type-agnostic. Validate generic code with at least one concrete use in a test or example, and do not rely on bounds for correctness — enforce contracts with concrete functions and tests.
