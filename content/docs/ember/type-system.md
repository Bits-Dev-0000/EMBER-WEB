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
| Tuple | `(T, U, ...)` | `(T, U, ...)` | only if all elements are copyable |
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
and forward references work. Duplicate parameters and redefining a built-in are
rejected (`duplicate parameter \`p\` in function \`f\``, `cannot redefine
builtin function \`print\``). `main` must take no parameters, return `Unit`, and
exist (`missing \`main\` function`).

### Default parameters

A parameter may be written `name: Type = expr`; all parameters after the first
default must also have defaults (`parameter \`b\` without a default value
follows a parameter with a default value`). Each default expression is checked
once against the parameter type in an empty scope:

- It cannot see caller locals or earlier parameters (`undefined variable`).
- Type mismatches report `mismatched types in default value for parameter
  \`a\`: expected \`Int\`, found \`String\``.
- Defaults are rejected on generic functions (`default parameter values are not
  supported on generic function \`id\``) and on nested functions (parse error).
- Calls may omit trailing defaulted arguments. The default expression is
  substituted at the call site; arity errors use `expects N to M arguments`.

### Function overloading

Concrete non-generic top-level functions may share a source name when their
parameter types differ:

- Two overloads with the same parameter count and parameter types report
  `duplicate function \`f\``. `main` cannot be overloaded.
- Calls try each candidate by arity (counting omitted defaults) and unify the
  argument types. Exactly one match wins; zero matches report an arity or
  argument-type mismatch; more than one reports `ambiguous call to overloaded
  function \`f\``. Overloads with generic functions are not allowed.
- Using an overloaded name as a value reports `overloaded function \`f\` cannot
  be used as a value`. A single function can still be used as a value as
  before.
- Inherent methods on a type may be overloaded the same way. Ambiguous method
  calls report `ambiguous call to overloaded method`. A trait impl may not
  define the same method name twice.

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
context. Indexing requires an array or `String` base and an `Int` index
(`cannot index type \`Int\``, `array index must be \`Int\`, found \`String\``).
String indexing returns a one-character `String` (`""` when out of range) and
cannot be assigned to (`cannot assign to a string index: strings are
immutable`). Array index assignment unifies the element type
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
  into a specialized function name. A generic function can also be used as a
  value when all of its type arguments are written explicitly, for example
  `id::<Int>`; the resulting value has the specialized function type. Without
  type arguments, `generic function \`id\` cannot be used as a value`.
- Each concrete use of a generic struct or enum (`Box<Int>`, `Opt<String>`)
  creates a distinct instantiation; arity mismatches report `struct \`Box\`
  expects 1 type argument, found 2` (and the enum equivalent).
- Type arguments are inferred from call arguments or expected types. An
  explicit list may also be written on a generic function call with
  `::<...>` (`id::<Int>(x)`, `pair::<Int, String>(a, b)`). The count must
  match (`generic function \`id\` expects 1 type argument, found 2`) and each
  type is resolved like a normal type expression. Explicit type arguments on a
  non-generic function report `function \`f\` is not generic and takes no type
  arguments`; builtins, local function values, and enum variants reject them
  with a similar message.
- Generic struct and enum declarations are validated even when unused, using
  placeholder `Int` arguments, which catches recursive declarations and bad
  field or variant types. Generic function bodies are type-checked when called
  or when a generic function value is created: each use substitutes the
  concrete type arguments and checks the specialized body, so an unused
  generic function body is not type-checked. Bound names are still validated
  for every declaration.
- Generic parameters may record trait bounds (`<T: Show>`). Bound names are
  validated against declared and built-in traits (`unknown trait \`X\` in
  bound for \`T\``). At each generic function call, every concrete type
  argument must have an `impl Trait for Type`; otherwise the checker reports
  `type \`Int\` does not implement trait \`Show\` (required by bound \`T:
  Show\`)` with a help line. Because the body is checked per concrete
  instantiation, trait and inherent method calls inside the body resolve
  against the concrete type argument. Generic `impl` blocks and generic
  methods are rejected (`generic method \`f\` is not supported`).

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
- `%`: `Int` or `Float` (floating-point remainder)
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
| `channel_bounded(cap)` | `Int` capacity; result fresh `Channel<T>` |
| `try_send(ch, x)` / `send_timeout(ch, x, ms)` | `Channel<T>`, value `T`, optional `Int` timeout; result `Bool` |
| `try_recv(ch)` / `recv_timeout(ch, ms)` | `Channel<T>` and optional `Int` timeout; result `Option<T>` |
| `cancel(t)` / `is_finished(t)` / `detach(t)` | `Task<T>` (`cancel` and `is_finished` borrow); result `Unit` / `Bool` / `Unit` |
| `await_timeout(t, ms)` | `Task<T>` and `Int`; result `Option<T>` |
| `is_cancelled()` | zero arguments; result `Bool` |
| `scope_new()` | zero arguments; result `Int` |
| `scope_attach(s, t)` | `Int` scope handle and `Task<T>`; result `Unit` |
| `scope_wait(s)` / `scope_cancel(s)` | `Int` scope handle; result `Unit` |

Representative errors: `\`print\` expects 1 argument, found 2`, `\`len\`
expects an array or string, found \`Int\``, `\`push\` expects a variable as its
first argument`, `cannot push to immutable variable \`xs\`; declare it with
\`var\``, `cannot push to captured variable \`xs\``, `\`spawn\` expects a
function as its first argument, found \`Int\``, `function passed to \`spawn\`
expects N argument(s), found M`, `\`await\` expects a \`Task\`, found \`Int\``,
`\`channel\` expects 0 arguments, found 1`, `\`send\` expects a \`Channel\` as its
first argument, found \`Int\``, and `\`recv\` expects a \`Channel\`, found
\`Int\``. Task lifecycle errors include `\`cancel\` expects a \`Task\`, found
\`Int\``, `\`await_timeout\` expects a \`Task\`, found \`Int\``, and the
program-level error `a \`Task\` value cannot be captured by a closure`.

## `?` operator typing

`expr?` requires `expr` to have type `Result<T, E>` or `Option<T>`:

- On `Result<T, E>` the expression has type `T`. The enclosing function must
  return `Result<_, E2>` where `E2` unifies with `E`; an early `Err(e)`
  returns from the function. A mismatched error type reports `mismatched error
  type in \`?\`: expected ..., found ...`. Using `?` on a `Result` when the
  function does not return `Result` reports `` `?` on `Result` requires the
  enclosing function to return `Result`, found ... ``.
- On `Option<T>` the expression has type `T`; `None` returns early with
  `None`. The enclosing function must return `Option<_>`; otherwise the error
  is `` `?` on `Option` requires the enclosing function to return `Option`,
  found ... ``.
- Any other operand type reports `` `?` expects `Result` or `Option`, found
  ... ``.

`?` consumes its operand; the unwrapped value is a fresh value. It works in
functions and closures that declare a `Result` or `Option` return type.

## Control flow and return checking

- Conditions of `if` and `while` must be `Bool`: `` `if` condition must be
  `Bool`, found `Int` `` (same wording for `while`).
- `if` is checked in a fresh scope; only `if` with `else` counts as returning,
  and only when both branches return.
- Expression-style `if` checks both branches as value blocks and unifies their
  types; a mismatch reports `mismatched types in \`if\` branches: expected
  \`Int\`, found \`String\``. A missing `else` contributes branch type `Unit`,
  so `let x = if flag { 1 }` reports `expected \`Int\`, found \`Unit\`` (or the
  reverse depending on which branch is checked first).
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

`match` on an enum is checked for coverage: a missing variant with no wildcard
or binding arm is a `type` error (`non-exhaustive \`match\`: missing ...`).
Nested variant patterns only count as covering a variant when all nested fields
are irrefutable (bindings or wildcards). An arm after a catch-all arm, or a
duplicate arm that covers an already covered variant, gives
`warning[type]: unreachable match arm`. An empty match never counts as returning,
while a non-empty match counts as returning only when every arm's block returns.

## Known type-system limits

- No trait objects or dynamic dispatch beyond function values and method
  lookup; trait bounds are checked at call sites, and generic calls are
  monomorphized per concrete type.
- No generic impls or generic methods, no defaults on generic functions, and no
  overloading of generic functions or trait methods.
- Overloaded functions cannot be used as function values. Nested functions are
  non-recursive local closures and cannot have defaults.
- `match` reachability is a warning; missing variants are errors. Pattern
  matching has no literal patterns, guards, or `match` expressions.
- No field-level move tracking, full borrow checker, or mutable aliasing
  analysis.
- No tuples, string methods, or user `Copy`/`Clone` traits (use the
  `clone(x)` built-in); `std::collections` has a string-to-string hash map
  handle API. No implicit numeric conversions.
- Structs/enums with function-typed fields fail Rust's derives
  (`Arc<dyn Fn>` lacks `Debug`/`PartialEq`/`PartialOrd`).
- Diagnostics carry one span each (no multi-span labels); the CLI adds a
  source snippet, caret, filename, and `= help:` suggestions.
