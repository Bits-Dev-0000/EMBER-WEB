---
title: "4. Ownership and Value Semantics"
description: "Copy and non-Copy values, moves, inferred borrowing, and flow-sensitive checking."
---

Ownership is the central rule of Ember. Every value is owned by a binding, a parameter, or a temporary. `Copy` values can be duplicated freely; non-`Copy` values move.

## How it works

### Copy and non-Copy

`Copy` types are: `Int`, `Float`, `Bool`, `Unit`, function values, and `Channel<T>`. Everything else is **non-`Copy`**: `String`, arrays, structs, enums, `Task<T>`, and any composite that contains a non-`Copy` field.

```ember
fn main() {
    let a = 10
    let b = a        // Copy: a is still usable
    print(a + b)

    let s = "Ember"
    let t = s        // Move: s is no longer usable
    // print(s)      // error[ownership]: use of moved value
    print(t)
}
```

Users cannot declare their own `Copy` or `Clone` implementations; the compiler decides `Copy` structurally.

### Moves

Using a non-`Copy` value in a **move position** transfers it:

- Passing it by value to a function.
- Assigning it to another binding or to a field/element.
- Returning it from a function.
- Consuming a non-`Copy` field or array element moves the root value.
- `push(xs, x)` moves `x` into the array while borrowing `xs`.
- `send(ch, value)` moves `value` into the channel.
- `spawn(f, args...)` moves its arguments into the child task.
- `await(task)` moves the task handle.
- `expr?` moves the `Result`/`Option` operand and yields a fresh unwrapped value.

### Borrows

Reading a value does not move it. Several operations borrow their arguments:

- `print(x)` and `print_debug(x)` borrow `x`.
- `len(x)` borrows `x`.
- Field reads and array indexing borrow the base unless the read result itself is consumed.
- Method calls borrow the receiver (`self`).
- Operator operands borrow.

```ember
fn main() {
    let name = "Ember"
    print(name)      // borrow
    print(len(name)) // borrow
    let copy = name  // move, last use
    print(copy)
}
```

### Flow sensitivity

The checker tracks initialization and move state through `if`/`else` and `while`. On a branch merge, a value is considered moved if it was moved on any path that can reach the use. Reassigning a moved binding in every continuing path makes it usable again.

### Loops

Inside `while`, the state at the loop back edge is merged with the state at loop entry. A value moved inside the body must be reinitialized before the back edge if it is used again in the next iteration.

## Pros

- No garbage collector, no reference counting at the language level, and no aliasing bugs.
- Borrowing is invisible in source syntax: reads just work without `&`.
- Thread-safety falls out of moves: a spawned task cannot capture a non-`Copy` local that the parent still uses.

## Cons

- There is no explicit borrow or lifetime syntax, so you cannot write a function that holds a reference to caller data.
- You cannot opt a custom type into `Copy`.
- Getting a value from inside a struct or array by value moves the whole container, which often forces restructuring.
- `Task<T>` is non-`Copy`, and its `Clone` panics and `PartialEq` always returns false.

## Consistency implications

Every non-`Copy` type inherits the move rule. Struct and enum operations that consume a field move the root binding unless the field is `Copy`. Channels are `Copy` as shared handles, so sending them or storing them does not move them. Functions that only read can take values by move and return them, or rely on the borrowing builtins.

## Effects

Design APIs around ownership: functions that compute new values take inputs by value and return a new value; helpers that only print or measure can borrow through builtins. When a non-`Copy` value must be used twice, restructure the code so the first use borrows, or rebuild the value from `Copy` parts. Check the [memory model](/docs/ember/memory-model) reference for the full checker rules.
