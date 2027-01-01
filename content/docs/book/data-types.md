---
title: "3.2 Data Types"
description: "Int, Float, Bool, Unit, String, arrays, and why Ember has no implicit conversions."
---

Ember has a small set of primitive types and a few ways to build composite types. Every value has one static type that is known before the program runs.

## How it works

| Type | What it holds | Notes |
| --- | --- | --- |
| `Int` | 64-bit signed integer | The minimum literal is written `-9223372036854775807 - 1`. |
| `Float` | 64-bit IEEE floating-point number | Digits on both sides of the dot (`1.5`, `0.0`) or exponent form (`1e5`); underscores allowed. `%` works on floats. |
| `Bool` | `true` or `false` | Used by conditions and logic operators. |
| `Unit` | The absence of a value | The type of functions with no return value. `print` rejects `Unit`. |
| `String` | Immutable text | Single-line literals, char literals (`'a'`), and `s[i]` indexing that returns a one-character `String`. No methods. |
| `[T]` / `Array<T>` | Dynamic array of `T` | Created with `[1, 2, 3]`. Out-of-bounds indexing panics. |
| struct types | Named product types with fields | Declared with `struct`. |
| enum types | Tagged unions with variants | Declared with `enum`. |
| `Task<T>` | A spawned task result | Non-`Copy`. |
| `Channel<T>` | A channel handle | `Copy` shared handle; the two types are copyable. |

### Literals and conversions

```ember
fn main() {
    let count: Int = 42
    let ratio: Float = 1.5
    let ready: Bool = true
    let name: String = "Ember"

    let sum = count + 1          // Int + Int -> Int
    let scaled = ratio * 2.0     // Float * Float -> Float
    print(sum)
    print(scaled)
    print(ready)
    print(name)
}
```

There are no implicit numeric conversions. `Int` and `Float` do not mix in arithmetic or comparison. Convert explicitly where the language offers a way, or work in one numeric type. `print` accepts primitive and composite values directly; `print_debug` prints a debug form. `len` returns the length of a `String` (in characters) or an array.

### Strings

String literals are single-line and support the escapes `\n`, `\t`, `\r`, `\\`, `\"`, and `\0`. A single-quoted character literal such as `'a'` is a one-character `String`. `+` concatenates two `String` values. `len(s)` counts characters. `s[i]` returns the character at index `i` as a one-character `String` (`""` when out of range); strings are immutable, so you cannot assign to an index. There are no string methods and no multiline or raw string syntax.

### Arrays

Arrays are written `[1, 2, 3]` or with an explicit type `var xs: [Int] = [1, 2]`. `len(xs)` gives the number of elements. `push(xs, value)` appends a value. Indexing is `xs[i]`; an out-of-bounds index panics. `Array<T>` is another spelling for `[T]`.

## Pros

- The type set is tiny enough to hold in your head.
- No implicit conversions eliminate a whole class of silent numeric bugs.
- `print` and `print_debug` work on values directly, which helps exploration.

## Cons

- Tuples are supported: `(Int, String)`, element access `t.0`, destructuring `let (a, b) = t`, and tuple patterns in `match`. `std::collections` has a String-to-String hash map (`hashmap_*`); `Map`/`Set` are array-based.
- String-to-number uses the `parse_int`/`parse_float` builtins; number-to-string uses `str`; `format_float(value, decimals)` formats floats.
- Hex (`0xFF`), underscore (`1_000`), exponent (`1.5e2`) and character (`'a'`) literals are supported; `%` works on `Int` and `Float`.

## Consistency implications

Because there are no implicit conversions, operators require matching operand types. Because `Unit` is not printable, every `print` argument must have a concrete printable type. Because `String` is not `Copy`, passing a string to a function that takes `String` by value moves it unless the callee borrows it. Arrays are also non-`Copy`.

## Effects

Expect to write small helpers for formatting and parsing. Prefer `Int` for counts and indices, reserve `Float` for real arithmetic, and keep strings short-lived or pass them through functions that borrow them (for example `print` and `len`).
