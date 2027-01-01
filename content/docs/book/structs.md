---
title: "5. Structs"
description: "Named product types, construction, fields, methods, and value-semantics costs."
---

Structs group named fields into one type. They are the main way to build data records in Ember.

## How it works

```ember
struct Point {
    x: Int,
    y: Int,
}

impl Point {
    fn sum(self) -> Int {
        return self.x + self.y
    }

    fn shift(self, dx: Int, dy: Int) -> Point {
        return Point { x: self.x + dx, y: self.y + dy }
    }
}

fn main() {
    var p = Point { x: 1, y: 2 }
    p.x = 5
    print(p.sum())
    let moved = p.shift(1, 1)
    print(moved.sum())
}
```

- A struct is declared with `struct Name { field: Type, ... }`. Fields are comma-separated.
- Values are built with `Point { x: 1, y: 2 }`. Every field must be present. Field shorthand `Point { x, y }` uses locals with the same names.
- Fields are read with `p.x`. Writing `p.x = 5` needs a mutable root binding (`var p`).
- Inherent methods are declared in `impl Point { ... }`. A method takes `self` as its first parameter and borrows the receiver.
- Structs can be generic: `struct Box<T> { value: T }`. Generic type arguments are inferred at construction or written explicitly.

### Ownership rules

Structs are **non-`Copy`** by default unless all their fields are `Copy`? No: Ember decides `Copy` structurally, but user structs are treated as non-`Copy` values in the memory model — a struct containing only `Int` fields still moves as a whole when passed by value. Reading `p.x` borrows `p`. Consuming a non-`Copy` field (`let s = p.name` where `name: String`) moves the root binding `p`. Assigning `p.x = 5` requires `p` to be a mutable, uncaptured local.

### Limits

- Structs cannot contain themselves recursively, directly or through another composite type.
- Structs with function-typed fields fail code generation because generated Rust derives cannot be formed for them.
- There are no associated constants, no visibility keywords, no constructors other than the literal form, and no tuple structs.

## Pros

- Named fields make data self-documenting.
- Methods keep behaviour next to data without inheritance.
- Value semantics avoid shared mutable state between unrelated code.

## Cons

- Every field must be present at construction. Field shorthand `Point { x, y }` uses locals with the same names; field order does not matter.
- Moving a non-`Copy` field out of a struct moves the whole struct.
- No `Copy` opt-in for small structs, so even two-`Int` structs move on assignment and argument passing.
- Recursive data structures must be built with enums and indirection patterns the language supports (see the enum chapter), not direct recursion.

## Consistency implications

Because methods borrow `self`, they cannot move the receiver out unless they take it by value through another function. Because field reads borrow and field writes require a mutable root, methods that mutate need a `var` binding and cannot run on values captured by a closure. Generic structs monomorphize per concrete type argument, so each instantiation produces its own Rust type.

## Effects

Model small records as structs, but expect moves when passing them by value. Return new structs from transformation methods (`shift` above) instead of mutating shared state. Keep function pointers in separate module-level bindings rather than struct fields.
