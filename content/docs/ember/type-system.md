---
title: "Type system"
description: "Primitive and composite types, inference, generics, traits, operators, and checking."
---

Implementation: `crates/ember-typeck/src/lib.rs`.

Ember is statically typed. Every expression and binding is given a concrete
type before ownership checking and code generation; type errors are reported
with phase `type`. There is no subtyping and no implicit numeric conversion:
`1` is always `Int`, `1.0` is always `Float`, and `Int` and `Float` never mix
without an explicit conversion (which the language does not provide).

## Types

| Type | Source spelling | Rust representation | `Copy`? |
| --- | --- | --- | --- |
| Integer | `Int` | `i64` | yes |
| Float | `Float` | `f64` | yes |
| Boolean | `Bool` | `bool` | yes |
| String | `String` | `String` | **no** |
| Unit | `Unit` (or omitted return) | `()` | yes |
| Array | `[T]` or `Array<T>` | `Vec<T>` | **no** |
| Struct | `Name` / `Name<Args>` | generated Rust struct | **no** |
| Enum | `Name` / `Name<Args>` | generated Rust enum | **no** |
| Function | `fn(A, B) -> R` | `Arc<dyn Fn(A, B) -> R + Send + Sync>` | yes |
| Channel | `Channel<T>` | runtime channel handle | yes (shared handle) |
| Task | `Task<T>` | runtime task handle | **no** |
| Inference variable | internal only | — | — |

`Type::Var` exists only inside the checker and never survives into a finished
`TypedProgram`. `Self` inside an impl block resolves to the impl target type;
outside an impl it is `unknown type \`Self\``. `Array`, `Channel`, and `Task`
require exactly one type argument (`\`Channel\` expects 1 type argument`).

`Unit` is a first-class type in signatures and inference but cannot be printed
(`\`print\` cannot print a \`Unit\` value`). It is the type of statements such as
assignments and `while`, and of functions without a return type.

## Signatures and inference

Top-level functions declare parameter types and, optionally, a return type
(omitted means `Unit`):

```ember
fn add(a: Int, b: Int) -> Int {
    return a + b
}
```

All function signatures are collected before any body is checked, so recursion
and forward references work. Duplicate function names, duplicate parameters,
and redefining a built-in are rejected (`duplicate function \`f\``,
`duplicate parameter \`p\` in function \`f\``, `cannot redefine builtin function
\`print\``). `main` must take no parameters, return `Unit`, and exist
(`missing \`main\` function`).

Local bindings infer their type from the initializer and may carry an optional
annotation:

```ember
let x = 1                 // Int
let y: Int = x + 1        // annotation checked against the initializer
let s = "hello"           // String
```

An annotation that disagrees with the initializer is a type error
(`mismatched types in \`let y\`: expected \`Int\`, found \`String\``). Shadowing
is allowed and may change the binding's type. The checker unifies inference
variables and reports the first concrete mismatch; empty array literals take
their element type from context.

## Composite types

### Structs

```ember
struct Point {
    x: Int,
    y: Int,
}

let p = Point { x: 1, y: 2 }
```

Structs are nominal, may be generic (`struct Box<T> { value: T }`), and require
every declared field in a literal, in any order. Errors include:

- `unknown struct \`Nope\``
- `missing field \`y\` in struct literal of \`Point\``
- `mismatched types in field \`x\` of \`Point\`: expected \`Int\`, found \`String\``
- `duplicate field \`x\``
- `no field \`y\` on struct \`Point\``
- `cannot access field \`y\` on type \`Int\``
- `duplicate struct \`Point\``
- `recursive struct \`Node\` is not supported`

Field reads have the field's type; field assignment requires a mutable root
binding and a value of the field's type.

### Enums

```ember
enum Opt<T> {
    Some(T),
    None,
}

let a: Opt<String> = Some("yes")
let b: Opt<Int> = None
```

Enums are nominal and generic; variants may carry zero or more positional
values (`Name`, `Name(T, ...)`). Variant construction type-checks its arguments
against the selected instantiation, and errors include `unknown enum variant
\`Missing\``, `enum variant \`Opt::None\` expects 0 arguments, found 1`, and
`recursive enum \`List\` is not supported`. Duplicate enums are reported as
`duplicate enum \`Opt\``.

`Option<T>` (`Some(T)`, `None`) and `Result<T, E>` (`Ok(T)`, `Err(E)`) are
built-in generic enums. They are injected into the checker before type
checking; a user-declared enum with the same name takes precedence, and an
unqualified variant prefers a user enum over a built-in one.

Unqualified variant names resolve to the first enum in the program that
declares a variant with that name; use `Enum::Variant` (or, across modules,
`alias::Enum::Variant`) to disambiguate.

### Arrays

`[T]` is sugar for `Array<T>`. Array literals unify all element types
(`mismatched types in array element`); an empty literal `[]` is inferred from
context. Indexing requires an array base and an `Int` index
(`cannot index type \`Int\``, `array index must be \`Int\`, found \`String\``),
and index assignment unifies the element type
(`mismatched types in array assignment: expected \`Int\`, found \`String\``).

## Generics and monomorphization

Generic functions, structs, and enums use `<T>` parameters:

```ember
struct Box<T> {
    value: T,
}

enum Opt<T> {
    Some(T),
    None,
}

fn wrap<T>(x: T) -> Box<T> {
    return Box { value: x }
}

fn first<T>(xs: [T]) -> T {
    return xs[0]
}
```

- Every generic function call is monomorphized for the concrete argument types
  into a specialized function name; generic functions cannot be used as values
  (`generic function \`id\` cannot be used as a value`).
- Each concrete use of a generic struct or enum (`Box<Int>`, `Opt<String>`)
  creates a distinct instantiation; arity mismatches report `struct \`Box\`
  expects 1 type argument, found 2` (and the enum equivalent).
- Type arguments are inferred from call arguments or expected types. Explicit
  generic arguments in expressions (`id::<Int>(x)`) are not supported.
- Generic declarations are validated even when unused, using placeholder `Int`
  arguments, which catches recursive declarations and bad field types.
- Generic parameters may record trait bounds (`<T: Show>`). Bound names are
  validated against declared and built-in traits (`unknown trait \`X\` in
  bound for \`T\``). At each generic function call, every concrete type
  argument must have an `impl Trait for Type`; otherwise the checker reports
  `type \`Int\` does not implement trait \`Show\` (required by bound \`T:
  Show\`)` with a help line. Bounds are not used for method lookup inside the
  generic body. Generic `impl` blocks and generic methods are rejected
  (`generic method \`f\` is not supported`).

## Traits and impls

```ember
trait Show {
    fn show(self) -> String
}

struct Point {
    x: Int,
    y: Int,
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
```

Traits declare method signatures (parameter and return types optional for the
return). `impl Trait for Type` requires a known trait or one of the built-in
operator traits; an unknown trait reports `unknown trait \`Nope\``. Inherent
impls (`impl Type`) add methods without a trait. Methods are stored on the
receiver type and called with `.method(args)`; `self` resolves to that type.

Each trait impl is validated: a missing trait method reports `missing method
\`show\` in \`impl Show for Point\``, an extra method reports `method \`x\` is
not declared in trait \`Show\``, and a signature mismatch reports `method
\`show\` does not match trait \`Show\`: expected \`(Point) -> String\`, found
...`. Implementing the same trait twice for one type reports `conflicting trait
implementation: \`impl Show for Point\` is already defined`. Built-in operator
traits require their method name, two parameters, and the return type (`Self`
for arithmetic, `Bool` for `Eq`/`Ord`). Method errors include
`duplicate method \`f\` on \`S\``, `no method \`missing\` for type \`S\``,
`method \`get\` expects 0 arguments, found 1`, and `mismatched types in
receiver of \`get\`: expected \`S\`, found \`Int\``. Methods on generic types are
instantiated through generic struct/enum arguments; generic methods themselves
are unsupported.

## Operators

Operators are resolved as follows. First the operand types are unified: mixed
operand types are `mismatched operand types for \`+\`: \`Int\` and
\`String\``. Then, for overloadable binary operators, the checker looks for a
method on the operand type:

| Operator | Method on operand type |
| --- | --- |
| `+` | `add` |
| `-` | `sub` |
| `*` | `mul` |
| `/` | `div` |
| `%` | `rem` |
| `==`, `!=` | `eq` (`!=` negates the result) |
| `<`, `>`, `<=`, `>=` | `lt` (`>` and `<=` swap operands; `<=` and `>=` negate) |

When a matching method exists it must take two parameters (including `self`),
otherwise `operator \`+\` method \`add\` expects 2 parameters, found 1`; its
arguments are checked against the operand types, and comparisons must return
`Bool` (`operator \`==\` method \`eq\` must return \`Bool\`, found \`Int\``).
Overloaded operator calls receive borrowed operands, so using `a + b` does not
consume `a` or `b`.

Without a matching method, built-in rules apply:

- `+`: `Int`, `Float`, or `String`
- `-`, `*`, `/`: `Int` or `Float`
- `%`: `Int` only
- `<`, `<=`, `>`, `>=`: `Int`, `Float`, or `String`, producing `Bool`
- `==`, `!=`: any unified type, producing `Bool`
- `&&`, `||`: `Bool` only (not overloadable)
- unary `-`: `Int` or `Float`; unary `!`: `Bool`

Unsupported combinations produce `operator \`+\` is not defined for \`S\``,
`unary \`-\` expects \`Int\` or \`Float\`, found \`String\``, or `operand of \`!\`
must be \`Bool\`, found \`Int\``. A type with `eq` but no `lt` supports `==`/`!=`
while ordering falls back to built-in rules and therefore errors for user
types.

## Closures and function types

A closure expression has type `fn(Params) -> Ret`:

```ember
let double = |x: Int| -> Int {
    return x * 2
}
print(double(21))
```

Closure parameters require annotations. An explicit return type is checked; an
inferred closure with no `return` gets `Unit`, otherwise its return type is
inferred from the returned expressions. Returning on only some paths is
rejected for non-`Unit` closures: `closure with return type \`Int\` may finish
without returning a value`. Duplicate closure parameters report `duplicate
parameter \`x\` in closure`.

Closures may capture outer locals, including those of enclosing closures;
assigning to a captured variable is rejected (`cannot assign to captured
variable \`x\``). Calls through local function values are checked against the
stored `fn` type; calling a non-function reports `\`x\` is not a function (found
\`Int\`)`. Named functions also have function types and can be passed, stored,
and returned.

## Built-in function typing

| Built-in | Typing |
| --- | --- |
| `print(x)`, `print_debug(x)` | one non-`Unit` argument, result `Unit` |
| `len(x)` | `[T]` or `String` → `Int` |
| `push(xs, x)` | mutable, non-captured local array `var`; element unifies; result `Unit` |
| `spawn(f, args...)` | first argument function `fn(args...) -> R`; result `Task<R>` |
| `await(t)` | `Task<T>` → `T` |
| `channel()` | zero arguments; result fresh `Channel<T>` |
| `send(ch, x)` | `Channel<T>` and value unified to `T`; result `Unit` |
| `recv(ch)` | `Channel<T>` → `T` |

Representative errors: `\`print\` expects 1 argument, found 2`, `\`len\`
expects an array or string, found \`Int\``, `\`push\` expects a variable as its
first argument`, `cannot push to immutable variable \`xs\`; declare it with
\`var\``, `cannot push to captured variable \`xs\``, `\`spawn\` expects a
function as its first argument, found \`Int\``, `function passed to \`spawn\`
expects N argument(s), found M`, `\`await\` expects a \`Task\`, found \`Int\``,
`\`channel\` expects 0 arguments, found 1`, `\`send\` expects a \`Channel\` as its
first argument, found \`Int\``, and `\`recv\` expects a \`Channel\`, found
\`Int\``.

## Control flow and return checking

- Conditions of `if` and `while` must be `Bool`: `` `if` condition must be
  `Bool`, found `Int` `` (same wording for `while`).
- `if` is checked in a fresh scope; only `if` with `else` counts as returning,
  and only when both branches return.
- `while` never counts as returning and type-checks to `Unit`.
- Functions with non-`Unit` return type must return on every path
  (`function \`f\` with return type \`Int\` may finish without returning a
  value`). `return expr` checks against the return type (`mismatched types in
  return: expected \`Int\`, found \`String\``); bare `return` is allowed for
  `Unit` functions.
- Blocks and statements are checked with their own scopes; assigning to an
  immutable binding reports `cannot assign to immutable variable \`x\`; declare
  it with \`var\``, and other targets report `invalid assignment target: only
  variables, fields and indices can be assigned`.

## `match` typing

`match` is a statement with blocks as arm bodies. It accepts any scrutinee
type, not only enums. Each arm opens a fresh scope; patterns are checked
against the scrutinee type:

- `_` matches any value and binds nothing.
- A qualified or uppercase name with optional parenthesized bindings is an
  enum variant pattern (`Opt::Some(v)`).
- A lowercase name without parentheses is a binding; lowercase with
  parentheses is treated as a variant pattern. Pattern bindings cannot have
  fields (`pattern bindings cannot have fields`).
- Variant patterns check the variant exists and its argument count/types match
  (`unknown enum variant \`Missing\``, `enum variant \`Opt::None\` expects 0
  arguments, found 1`, `mismatched types in match pattern: expected \`A\`,
  found \`B\``).

`match` on an enum is checked for coverage: a missing variant gives a
`warning[type]: non-exhaustive \`match\`: missing ...` unless a wildcard or
binding arm is present. Nested variant patterns only count as covering a
variant when all nested fields are irrefutable (bindings or wildcards). An arm
after a catch-all arm, or a duplicate arm that covers an already covered
variant, gives `warning[type]: unreachable match arm`. An empty match never
counts as returning, while a non-empty match counts as returning only when
every arm's block returns.

## Known type-system limits

- No trait objects or dynamic dispatch beyond function values and method
  lookup; trait bounds are not used for generic-body method resolution.
- No generic impls, generic methods, or explicit generic arguments at call
  sites.
- `match` exhaustiveness and reachability are warnings, not errors; pattern
  matching has no literal patterns, guards, or `match` expressions.
- No field-level move tracking, full borrow checker, or mutable aliasing
  analysis.
- No tuples, maps, string indexing/methods, user `Copy`/`Clone` traits (use
  the `clone(x)` built-in), or implicit numeric conversions.
- Structs/enums with function-typed fields fail Rust's derives
  (`Arc<dyn Fn>` lacks `Debug`/`PartialEq`/`PartialOrd`).
- Diagnostics carry one span each (no multi-span labels); the CLI adds a
  source snippet, caret, filename, and `= help:` suggestions.
