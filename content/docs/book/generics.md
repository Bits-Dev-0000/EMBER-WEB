---
title: "10. Generics"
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
- Type arguments are **inferred at the call site** for functions and at construction for composites. You can also write them explicitly with `::<...>`, for example `id::<Int>(7)` or `pair::<Int, String>(a, b)`. A call still needs `(` after the type arguments. The same syntax creates a generic function value when it is not followed by a call, for example `id::<Int>`.
- Each concrete instantiation is monomorphized to its own generated type or function.

### Trait bounds

Bounds can be written on generic declarations, for example `fn show_it<T: Show>(x: T) -> String`. Bound names are validated against declared traits and the built-in operator traits (`Add`, `Sub`, `Mul`, `Div`, `Rem`, `Eq`, `Ord`); an unknown name reports `unknown trait ... in bound for ...`.

When a generic function is called, every concrete type argument must have an `impl Trait for Type`, or the call reports `type ... does not implement trait ... (required by bound ...)` with a help line. Each call substitutes the concrete type arguments and checks the specialized body, so trait and inherent method calls inside the body resolve against the concrete type. A conflicting impl (the same trait implemented twice for one type) is reported as `conflicting trait implementation`.

### Placeholder validation

Generic struct and enum declarations are validated even when never used, with type parameters represented by a placeholder (`Int`). This catches recursive declarations and bad field or variant types early. Generic function bodies are not checked until the function is called: each call monomorphizes the body with the concrete type arguments, so an unused generic function body can hide type errors.

### Limits

- Generic functions can be used as values only with complete explicit type arguments, for example `id::<Int>`.
- Explicit type arguments work only on generic function calls; non-generic functions, builtins, local function values, and enum variants reject them.
- Generic methods and generic `impl` blocks are supported: `impl<T> Foo<T> { fn get(self) -> T { ... } }`.
- No trait objects, no associated types, no const generics, no specialization.
- Bounds are checked at call sites. There is no separate runtime dispatch through a bound; each call is monomorphized to concrete code.

## Pros

- Generic containers like `Box<T>` and `Opt<T>` work without runtime overhead.
- Inference removes most annotation noise.
- Monomorphization produces concrete Rust types that the backend can compile reliably.

## Cons

- Unused generic struct and enum declarations still need to pass checking against placeholder types; unused generic function bodies are not checked until called.
- Bounds constrain call sites; inside the body, method calls resolve against the concrete type used at each call.
- Generic functions without explicit type arguments cannot be stored in variables or passed to higher-order functions; write `id::<Int>` or wrap them in a closure or concrete function.

## Consistency implications

Because generics are monomorphized, code size grows with each distinct instantiation. Because trait bounds are checked at call sites and each body is checked with its concrete type arguments, methods inside a generic body must exist on every type the function is called with. Unused generic function bodies are skipped, so cover generic helpers with at least one call in a test or example.

## Effects

Use generics for small reusable containers and identity/selection helpers. Keep generic bodies simple. Put trait bounds on generic functions so missing trait impls fail at the call site, and call each generic helper from a test or example so its body is type-checked.
