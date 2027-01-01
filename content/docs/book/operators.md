---
title: "Appendix B: Operators"
description: "Operator groups, precedence, associativity, and supported numeric operations."
---

Ember's operator set is small and mostly follows Rust. This appendix lists precedence and the rules for each operator.

## Precedence

From highest to lowest:

| Level | Operators | Notes |
| --- | --- | --- |
| 1 | postfix `.field`, `.method(args)`, `arr[i]` | left to right |
| 2 | unary `-`, `!` | right to left |
| 3 | `*`, `/`, `%` | left to right |
| 4 | `+`, `-` | left to right |
| 5 | `<`, `<=`, `>`, `>=` | left to right; chaining does not work as math comparison |
| 6 | `==`, `!=` | left to right |
| 7 | `&&` | left to right, short-circuit, `Bool` only |
| 8 | `\|\|` | left to right, short-circuit, `Bool` only |

Postfix `?` has the same tight precedence as `.field` and `[i]`: `get()?.value` unwraps first. Assignment (`=`) is a statement, not an expression. Parentheses group expressions. There are no compound assignment operators (`+=`, `-=`, etc.) and no `&` borrow operator.

## Built-in operand rules

| Operator | Allowed types | Result |
| --- | --- | --- |
| `+` | `Int`, `Float`, `String` (same type on both sides) | same type |
| `-`, `*`, `/` | `Int` or `Float` (same type) | same type |
| `%` | `Int` or `Float` (same type) | same type |
| `<`, `<=`, `>`, `>=` | `Int`, `Float`, `String` | `Bool` |
| `==`, `!=` | any unified type | `Bool` |
| `&&`, `\|\|` | `Bool` | `Bool` |
| unary `-` | `Int` or `Float` | same type |
| unary `!` | `Bool` | `Bool` |

Mixed operand types are rejected (`mismatched operand types for '+'`). There is no implicit numeric conversion; `%` works on `Int` and `Float`.

## Operator overloading

User types can overload binary operators through built-in operator traits. The compiler looks up a method on the operand type:

| Operator | Method on operand type |
| --- | --- |
| `+` | `add` |
| `-` | `sub` |
| `*` | `mul` |
| `/` | `div` |
| `%` | `rem` |
| `==`, `!=` | `eq` (`!=` negates the result) |
| `<`, `>`, `<=`, `>=` | `lt` (`>` and `<=` swap operands; `<=` and `>=` negate) |

A matching method must take two parameters including `self`. Comparison methods must return `Bool`. Overloaded operands are passed borrowed, so `a + b` does not move `a` or `b`. `&&` and `||` cannot be overloaded. A type with `eq` but no `lt` supports `==`/`!=` while ordering still fails for user types.

```ember
struct Vec2 {
    x: Int,
    y: Int,
}

impl Vec2 {
    fn add(self, other: Vec2) -> Vec2 {
        return Vec2 { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let a = Vec2 { x: 1, y: 2 }
    let b = Vec2 { x: 3, y: 4 }
    let c = a + b
    print(c.x)
}
```

## Pros

- Precedence matches familiar C-family languages.
- Operator overloading uses the same method syntax as ordinary methods.
- Short-circuit logic is built in and obvious.

## Cons

- No compound assignment and no operator overloading for `&&`/`||`.
- Chained comparisons like `a < b < c` do not mean a range; the first comparison yields `Bool`, which cannot be compared to `Int`.

## Consistency implications

Because operands must unify, mixing `Int` and `Float` requires explicit conversion in your own code. Because overloaded methods receive borrowed operands, operator use does not move non-`Copy` operands. Because `==` works on any unified type, equality on `Task<T>` compiles but always returns false, and equality on channels compares handle identity.

## Effects

Use helper functions for mixed numeric work. Implement `add`, `sub`, and `lt` methods on math-like structs so operators read naturally. Parenthesize chained comparisons or write separate comparisons joined with `&&`.
