---
title: "8. Arrays and Strings"
description: "Dynamic arrays, push rules, string concatenation and length, and ownership interactions."
---

Arrays and strings are the two built-in collections. Both are non-`Copy` values that move when consumed.

## How it works

### Arrays

```ember
fn main() {
    var xs: [Int] = [1, 2, 3]
    push(xs, 4)
    print(len(xs))     // 4
    print(xs[0])       // 1
    xs[1] = 20
    print(xs[1])       // 20
}
```

- Array types are written `[T]` or `Array<T>`. Literals are `[1, 2, 3]`.
- `len(xs)` returns the number of elements.
- `xs[i]` reads an element with an `Int` index. Out-of-bounds indexing panics.
- `xs[i] = v` writes an element. The root binding must be a mutable, non-captured local `var`.
- `push(xs, value)` appends a value. It **borrows `xs`** and **moves `value`**. `xs` must be a mutable, non-captured local `var`, and `value` must match the element type.

### Strings

```ember
fn main() {
    let first = "Hello"
    let second = ", Ember"
    let message = first + second
    print(message)      // Hello, Ember
    print(len(message)) // 12
}
```

- String literals are single-line. Escapes: `\n`, `\t`, `\r`, `\\`, `\"`, `\0`.
- `+` concatenates two `String` values and produces a new `String`.
- `len(s)` counts characters.
- There is no indexing (`s[0]` is invalid), no slicing, no comparison helpers beyond `==`/`!=`, no string methods, and no raw or multiline strings.
- `String` is non-`Copy`, so passing a string to a value-taking function moves it.

### Nested access

Field and index reads borrow the base. Writing into a nested place such as `p.items[0].name = ...` requires a mutable root. Reading a non-`Copy` element by value (`let s = xs[0]` where `xs: [String]`) moves the root array.

## Pros

- One array type and four operations cover most list work.
- `+` on strings is concise and always produces a fresh owned string.
- Borrowing for `print` and `len` avoids ceremony.

## Cons

- No pop, insert, remove, slice, sort, contains, or iteration helpers.
- No String building buffer; repeated `+` in a loop copies each time.
- No string indexing means parsing text means character-by-character work by hand.
- Out-of-bounds access is a runtime panic, not a compile-time error.

## Consistency implications

Because `push` borrows the array and moves the value, a pushed non-`Copy` value cannot be used after the call. Because `len` borrows, calling `len` never consumes its argument. Because arrays are non-`Copy`, returning one from a function moves it to the caller. Because indexing panics on out-of-bounds, always check `len` before looping with an index.

## Effects

Use `while i < len(xs)` loops with an index. For text building, consider keeping a small number of concatenations per loop or collecting pieces in an array and joining manually. Verify bounds before indexing, especially after `push` or conditional changes to the length.
