---
title: "2. A First Complete Program"
description: "A small multi-function program that ties values, control flow, structs, and output together."
---

This chapter combines what the toolchain does with the core language features in one program. Save it as `shapes.emb` and run `emberc run shapes.emb`.

## How it works

```ember
struct Rectangle {
    width: Int,
    height: Int,
}

impl Rectangle {
    fn area(self) -> Int {
        return self.width * self.height
    }
}

fn grow(value: Int, times: Int) -> Int {
    var current = value
    var i = 0
    while i < times {
        current = current * 2
        i = i + 1
    }
    return current
}

fn describe(shape: Rectangle) -> String {
    if shape.width == shape.height {
        return "square with area " + to_text(shape.area())
    }
    return "rectangle with area " + to_text(shape.area())
}

fn main() {
    var box = Rectangle { width: 3, height: 4 }
    box.width = 4
    print(describe(box))
    print(grow(3, 3))
}
```

This example needs a small helper to turn an `Int` into a `String`, because Ember has no built-in integer-to-string conversion:

```ember
fn to_text(value: Int) -> String {
    if value == 0 {
        return "0"
    }
    var digits = ""
    var current = value
    while current > 0 {
        let digit = current % 10
        if digit == 0 { digits = "0" + digits }
        else if digit == 1 { digits = "1" + digits }
        else if digit == 2 { digits = "2" + digits }
        else if digit == 3 { digits = "3" + digits }
        else if digit == 4 { digits = "4" + digits }
        else if digit == 5 { digits = "5" + digits }
        else if digit == 6 { digits = "6" + digits }
        else if digit == 7 { digits = "7" + digits }
        else if digit == 8 { digits = "8" + digits }
        else { digits = "9" + digits }
        current = current / 10
    }
    return digits
}
```

## What the program demonstrates

- **Structs** are named product types with fields. `Rectangle { width: 3, height: 4 }` builds a value.
- **Methods** live in `impl Rectangle`. `fn area(self) -> Int` borrows the receiver.
- **Mutability** is tied to the binding. `var box` allows `box.width = 4`; a `let` binding would reject it.
- **Ownership** moves `Rectangle` values. `describe(box)` takes `shape: Rectangle`, so the argument is moved into the function and a new `String` is returned. The program does not use `box` after that call.
- **Control flow** is `if`/`else if`/`else`, `while`, `loop`, `for` (`a..b` ranges and arrays), `break`, `continue`, and `match`.

## Pros

- The program is self-contained: no imports, no standard library, one entry point.
- Value semantics make `box.width = 4` a local change with no aliasing surprises.
- Methods read like fields with parentheses, and `self` is borrowed.

## Cons

- `print` accepts an `Int` directly, but string concatenation does not convert numbers automatically; use `str(value)` (or `format_float` for decimals) to build text from numbers.
- `describe` takes its argument by value, so calling it consumes `box`. Build a fresh `Rectangle` for each call.
- Use `for i in 0..n` for counts and `for x in xs` for arrays; `break` and `continue` control the loop.

## Consistency implications

Because `Rectangle` is not `Copy`, passing it to a function by value moves it. A field read borrows the base value, while consuming a non-`Copy` field or the whole struct moves the root binding. That is why `box.width = 4` works only while `box` is still owned by `main` and has not been moved.

## Effects

You now have a template for small Ember programs: helper functions first, one `main`, output through `print`. The next chapters explain each piece in detail.
