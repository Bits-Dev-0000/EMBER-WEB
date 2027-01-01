---
title: "11. Traits and Closures"
description: "Trait declarations and impl blocks, function values, closures, and capture rules."
---

Traits describe method sets. Closures and function values let you pass behaviour as data. Both are deliberately small.

## How it works

### Traits and impl blocks

```ember
struct Point {
    x: Int,
    y: Int,
}

trait Show {
    fn show(self) -> String
}

impl Show for Point {
    fn show(self) -> String {
        return "point"
    }
}

impl Point {
    fn sum(self) -> Int {
        return self.x + self.y
    }
}

fn main() {
    let p = Point { x: 2, y: 3 }
    print(p.show())
    print(p.sum())
}
```

- `trait Name { fn method(self, ...) -> Type }` declares required methods.
- `impl Trait for Type { ... }` provides them. `impl Type { ... }` adds inherent methods.
- Methods take `self` as the first parameter and borrow the receiver; other parameters follow normal value/move rules.
- Trait impls are validated: every trait method must be present (`missing method ...`), extra methods are rejected (`method ... is not declared in trait ...`), and parameter/return types must match (`method ... does not match trait ...`). Implementing the same trait twice for one type reports `conflicting trait implementation`.
- Built-in operator traits overload operators: `Add` (`+`), `Sub` (`-`), `Mul` (`*`), `Div` (`/`), `Rem` (`%`), `Eq` (`==`, `!=`), and `Ord` (`<`, `<=`, `>`, `>=`). The compiler looks up a method named `add`, `sub`, `mul`, `div`, `rem`, `eq`, or `lt` on the operand type. The impl must define that method with `self` plus one argument; arithmetic methods must return `Self`, comparison methods must return `Bool`. Overloaded operands are passed borrowed, so `a + b` does not move `a` or `b`.

### Function values and closures

```ember
fn double(n: Int) -> Int {
    return n * 2
}

fn apply(f: fn(Int) -> Int, value: Int) -> Int {
    return f(value)
}

fn main() {
    let add_one = |n: Int| -> Int {
        return n + 1
    }
    print(add_one(4))       // 5
    print(apply(add_one, 4)) // 5
    print(apply(double, 10)) // 20
}
```

- Function types are written `fn(A, B) -> R` (or `fn(A)` for `Unit`).
- Non-generic functions can be passed, stored, and spawned as values.
- Closures are **block-bodied**: `|params| -> ReturnType { ... }`. Expression-bodied closures (`|x| x + 1`) are rejected.
- Closures capture referenced outer locals. Non-`Copy` captures are cloned on read in generated code; capturing or closing over a moved value is a compile error. Assigning to a captured binding is rejected at compile time. Use `clone(x)` to make an explicit independent copy before a move.
- Generic functions cannot be used as values.

## Pros

- Traits and inherent methods share one `impl` mechanism and one call syntax.
- Closures make higher-order helpers like `apply` straightforward without lifetime annotations.
- Operator overloading uses the same trait machinery (`Add`, `Eq`, and friends).

## Cons

- No trait objects. Generic methods and generic `impl` blocks are supported. Bounds on generics check impls at call sites, and each call monomorphizes the body so trait methods resolve against the concrete type.
- Closures cannot mutate captured variables, and cloning non-`Copy` captures can be expensive.
- Expression-bodied closures are not accepted.

## Consistency implications

Because methods borrow `self`, closures that capture a non-`Copy` receiver clone it, so the original and the captured copy are independent. Because generic calls are monomorphized and trait bounds are checked at call sites, trait method calls inside a generic body work for concrete types that implement the trait. Because generic functions cannot be values, higher-order APIs take closures (`fn` types) or concrete functions instead.

## Effects

Use traits for readable method contracts and for operator overloading on math-like types. Keep closures small and prefer explicit capture-free functions when passing behaviour. The compiler checks trait impls and bounds at call sites; still test each implementation's behaviour.
