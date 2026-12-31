---
title: "Language guide"
description: "A complete tour of values, bindings, functions, composites, generics, traits, modules, and diagnostics."
---

Ember is a small, statically typed language with mutable value semantics that
compiles to a native executable through a Rust backend. This guide covers the
language as it is implemented today. For formal syntax see
[`SYNTAX.md`](SYNTAX.md); for types see [`TYPE_SYSTEM.md`](TYPE_SYSTEM.md); for
moves and borrows see [`MEMORY_MODEL.md`](MEMORY_MODEL.md); for concurrency see
[`CONCURRENCY.md`](CONCURRENCY.md).

## A first program

```ember
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn main() {
    let user = "Developer"
    print(greet(user))
}
```

Execution starts in `main`, which takes no parameters and returns `Unit`.
Programs may span multiple files imported with `import` (see
[Modules and imports](#modules-and-imports)).

## Values and types

Ember has five primitive types plus arrays, structs, enums, function values,
channels, and tasks:

| Type | Meaning | Copy? |
| --- | --- | --- |
| `Int` | 64-bit signed integer (`i64`) | yes |
| `Float` | 64-bit IEEE-754 floating point (`f64`) | yes |
| `Bool` | `true` or `false` | yes |
| `String` | growable UTF-8 text | **no** (moved on use) |
| `Unit` | the absence of a value | yes |
| `[T]` / `Array<T>` | growable array of `T` | **no** |
| `struct` | named record with typed fields | **no** |
| `enum` | named tagged union | **no** |
| `fn(A) -> R` | first-class function value / closure | yes (reference-counted) |
| `Channel<T>` | channel handle | yes (shared handle) |
| `Task<T>` | handle to a spawned computation | **no** |

Non-`Copy` values are consumed when used in a move position; see
[`MEMORY_MODEL.md`](MEMORY_MODEL.md). Local bindings infer their type from the
initializer; an explicit `: Type` annotation is optional.

```ember
let count = 1                 // Int
var total = 1.5               // Float
let name: String = "Ember"   // explicit annotation
let xs: [Int] = []            // empty array needs context
```

Numbers do not convert implicitly: `1` is always `Int` and `1.0` is always
`Float`. There is no `Float` `%`, and `-9223372036854775808` cannot be written
as a literal because the lexer rejects `9223372036854775808`; use
`-9223372036854775807 - 1` instead.

## Bindings and assignment

`let` creates an immutable binding; `var` creates a mutable one. Reassignment
uses `=`. Fields on structs and array elements are assignable when the root
variable is mutable.

```ember
let fixed = 1
var counter = 0
counter = counter + 1

// fixed = 2   // error: cannot assign to immutable variable
```

Shadowing an existing binding with a new `let` is allowed and may change its
type:

```ember
let x = 1
let x = "text"
```

Assignment targets are variables, fields, and array indices. Assigning to a
captured variable inside a closure is rejected (`cannot assign to captured
variable`). String concatenation in a loop is the common pattern for
accumulating text:

```ember
fn exclaim(text: String, times: Int) -> String {
    var result = text
    var i = 0
    while i < times {
        result = result + "!"
        i = i + 1
    }
    return result
}
```

## Functions and control flow

Functions declare parameter and return types explicitly. Omitting `-> Type`
means the return type is `Unit`. Recursion and forward references work because
all signatures are collected before bodies are checked.

```ember
fn fib(n: Int) -> Int {
    if n < 2 {
        return n
    }
    return fib(n - 1) + fib(n - 2)
}
```

Control flow consists of `if` / `else if` / `else`, `while`, `loop`, `for`,
and `match`. Conditions must be `Bool`. Braces are required; blocks do not
produce values, so non-`Unit` functions return explicitly on every path. A
function with a non-`Unit` return type whose body can fall through is a type
error.

```ember
var i = 0
while i < 3 {
    if i == 1 {
        print("one")
    } else {
        print(i)
    }
    i = i + 1
}
```

`for name in start..end { ... }` runs with `name: Int` from `start` to
`end - 1` (the end is excluded). `for name in array { ... }` visits every
element once; the array is borrowed, so it stays usable after the loop.
`loop { ... }` repeats until `break` or `return`. `break` leaves the nearest
loop and `continue` starts its next iteration; both are errors outside a loop.
The loop variable is immutable and gets a fresh value on each iteration.

```ember
for i in 0..3 {
    print(i)              // 0, 1, 2
}

for x in [10, 20] {
    if x == 10 {
        continue
    }
    print(x)              // 20
}
```

`match` on an enum gives a `warning[type]` from `emberc check` when a variant
has no arm and there is no wildcard or binding arm. Arms after a catch-all arm
(`_` or a binding) and duplicate arms that cover the same variant again give
`unreachable match arm` warnings. The program still compiles and an unmatched
value does nothing at run time.

Bare `return` (or `return` with no following expression) returns `Unit`; a
bare `return` may be written before `}`, `;`, or at the end of a block.
Statements are separated by newlines or `;`.

## Composite types

### Structs

```ember
struct Point {
    x: Int,
    y: Int,
}

impl Point {
    fn sum(self) -> Int {
        return self.x + self.y
    }
}

fn main() {
    let p = Point { x: 1, y: 2 }
    print(p.sum())
}
```

A struct literal must provide every declared field (in any order); duplicate or
missing fields are type errors. Fields are read with `.field` and written with
`.field = value` when the root binding is `var`.

### Enums

```ember
enum Opt<T> {
    Some(T),
    None,
}

fn main() {
    let a: Opt<String> = Some("yes")
    let b: Opt<Int> = None
    match a {
        Opt::Some(v) => { print(v) }
        Opt::None => { }
    }
}
```

Variants are constructed with `EnumName::Variant` or `EnumName::Variant(value,
...)`. Unqualified variant names resolve when the variant is unambiguous in
scope; cross-module variants should be written fully qualified as
`alias::Enum::Variant`. Match is statement-only: missing variants give a
warning (not an error), and unmatched values do nothing at run time.

Two enums are built in and need no declaration: `Option<T>` with `Some(T)` and
`None`, and `Result<T, E>` with `Ok(T)` and `Err(E)`. A user-declared enum with
the same name replaces the built-in one.

### Arrays

```ember
fn first<T>(xs: [T]) -> T {
    return xs[0]
}

fn main() {
    var xs = [1, 2, 3]
    push(xs, 4)
    print(len(xs))     // 4
    print(xs[0])       // 1
    xs[0] = 10
}
```

`[T]` is shorthand for `Array<T>`. Array literals need consistent element types;
an empty literal `[]` takes its type from context. Indexing requires an `Int`
index and panics at run time when out of bounds. `len(xs)` returns the number of
elements; `len(s)` on a `String` counts characters. `push(xs, value)` appends to
a mutable local `var` array (not a captured or immutable binding).

## Generics

Generic functions, structs, and enums use angle-bracket parameters:

```ember
struct Box<T> {
    value: T,
}

fn wrap<T>(x: T) -> Box<T> {
    return Box { value: x }
}

fn main() {
    let b: Box<String> = wrap("hi")
    print(b.value)
}
```

Generics are monomorphized per concrete use: each generic function call and
each concrete struct/enum instantiation produces a specialized version. Type
arguments are inferred from the call/context; explicit generic arguments in
expressions (for example `id::<Int>(x)`) are not supported. Trait bounds
(`<T: Show>`) are checked when a generic function is called: the concrete type
argument must have an `impl Trait for Type` block, otherwise the call reports
`type ... does not implement trait ...`. Unknown bound names and conflicting
trait impls are rejected. Generic `impl` blocks and generic methods are not
supported. Recursive struct or enum definitions are rejected.

## Traits, methods, and operator overloading

Traits declare method signatures; `impl` blocks provide methods either for a
trait or inherently for a type.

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

fn main() {
    let p = Point { x: 1, y: 2 }
    print(p.show())
    print(p.sum())
}
```

Methods are called with `.method(args)`. Inside a method, `self` refers to the
receiver (and `Self` in types resolves to the impl target). Trait impls are
validated: every trait method must be present, methods must be declared by the
trait, and parameter/return types must match (`missing method ...`, `method ...
is not declared in trait ...`, `method ... does not match trait ...`).
Implementing the same trait twice for one type reports `conflicting trait
implementation`. Built-in operator traits require their method name and return
type (`add` returns `Self`, `eq`/`lt` return `Bool`).

Operators on user types are overloaded through built-in operator traits:
`Add` (`+`), `Sub` (`-`), `Mul` (`*`), `Div` (`/`), `Rem` (`%`), `Eq` (`==`,
`!=`), and `Ord` (`<`, `<=`, `>`, `>=`). The compiler looks up a two-parameter
method named `add`, `sub`, `mul`, `div`, `rem`, `eq`, or `lt` on the operand
type; `!=` negates `eq`, and ordering operators use `lt` (negated or with
swapped operands as appropriate). Comparison methods must return `Bool`. When a
type has no matching method, the built-in rules apply (`+` on
`Int`/`Float`/`String`, `- * /` on `Int`/`Float`, `%` on `Int`, ordering on
`Int`/`Float`/`String`, `==`/`!=` on any unified type). `&&` and `||` cannot be
overloaded. The method body receives the operands as borrowed arguments, so
overloaded operators do not move their operands.

## Closures and function values

Closures are block-bodied values with type `fn(Params) -> Ret`:

```ember
fn apply(f: fn(Int) -> Int, x: Int) -> Int {
    return f(x)
}

fn main() {
    let base = 10
    let add_base = |n: Int| -> Int {
        return n + base
    }
    print(apply(add_base, 5))    // 15
}
```

Closure parameters always need type annotations; the return type may be omitted
and is inferred from the body (or defaults to `Unit` when there is no `return`).
Named functions can also be used as function values. Closures capture referenced
outer locals; non-`Copy` captures are cloned on read in generated code, and
capturing or closing over a moved value is a compile error. Assigning to a
captured variable is rejected. Closures are block-bodied only and cannot take a
postfix chain directly (`|...| { ... }(x)` is not a call form).

## Built-in functions

| Built-in | Signature / behaviour |
| --- | --- |
| `print(value)` | prints a value followed by a newline; rejects `Unit` |
| `print_debug(value)` | prints the debug representation of a value |
| `len(value)` | length of an array or string as `Int` |
| `push(array, value)` | appends to a mutable local `var` array |
| `spawn(f, args...)` | starts `f(args...)` on a new thread, returns `Task<R>` |
| `await(task)` | waits for a `Task<T>` and returns its `T` |
| `channel()` | creates a fresh `Channel<T>` |
| `send(ch, value)` | sends a value on a channel |
| `recv(ch)` | blocks until a value is available and returns it |
| `close(ch)` | marks a channel closed; later `send` panics with `channel closed` |
| `str(value)` | turns `Int`, `Float`, `Bool`, or `String` into a `String` |
| `to_int(float)` | truncates a `Float` to `Int` (values outside the `Int` range saturate) |
| `to_float(int)` | converts an `Int` to `Float` |
| `assert(cond)` | panics with `assertion failed` when `cond` is `false` |
| `assert(cond, message)` | panics with `message` (a `String`) when `cond` is `false` |
| `clone(value)` | borrows `value` and returns an independent copy of the same type; rejects `Task` |

Built-in names cannot be redefined. `print` uses display formatting for
primitives and debug formatting for aggregates. `spawn`, `await`, `channel`,
`send`, `recv`, and `close` are described in [`CONCURRENCY.md`](CONCURRENCY.md).
`assert` is used by `emberc test` and `forge test`.

## Modules and imports

A program may split code across `.emb` files. Imports must appear at the top
level and are resolved relative to the importing file. Imported top-level
declarations (functions, structs, enums, traits, impls) are available through
the file alias, which defaults to the file stem or the final path segment.

```ember
// main.emb
import "lib/math.emb" as m
// import "lib/math"       // adds .emb -> lib/math.emb, default alias `math`
// import geo::vec         // loads geo/vec.emb, default alias `vec`

fn main() {
    print(m.add(1, 2))
}
```

An import may be written as a quoted path (`import "lib/math.emb"` or
`import "lib/math"`, which appends `.emb`) or as a module path
(`import geo::vec`, which loads `geo/vec.emb`). `as alias` overrides the
suggested alias. Qualified references use `alias::name` for functions, types,
and variants; nested imports join aliases with `::`. Missing modules and import
cycles are reported as import-phase diagnostics. Each canonical file is loaded
once under the first alias that reaches it. Imported source locations appear
as line/column without the file name.

## Comments

Line comments start with `//`. Block comments use `/* ... */` and do not nest.
There are no attributes. `///` lines directly above a top-level function are
not part of the grammar: `emberc doc` and `forge doc` read them as doc
comments for that function.

## Diagnostics and limits

Compile errors are reported with a phase (`lex`, `parse`, `import`, `type`,
`ownership`), a message, and a line/column when a source span is available.
See [`COMPILER.md`](COMPILER.md) for the error format and CLI behaviour.

Compile diagnostics include `file:line:column`, a source line with a `^`
caret, and `= help:` suggestions where the compiler has advice.

The standard library is available as embedded modules imported with
`import std::fs`, `import std::io`, `import std::collections`,
`import std::string`, `import std::net`, `import std::time`,
`import std::process`, `import std::env`, `import std::sync`, and
`import std::error`. See [`STDLIB.md`](STDLIB.md) for every function.

Ember v0 intentionally omits: generic impls/methods, explicit generic
arguments at call sites, `match` exhaustiveness errors (only a warning),
explicit borrow/lifetime syntax, user-defined `Copy`/`Clone` traits (use the
`clone(x)` built-in), field-level move tracking, full borrow checking,
multi-span diagnostics, tuples and maps, range steps, nested functions,
expression-bodied closures, string indexing or methods, and implicit numeric
conversions (use `str`, `to_int`, and `to_float`). `///` doc comments are read by the doc commands,
not by the lexer. Structs/enums containing function-typed fields fail Rust's
derives because `Arc<dyn Fn>` does not implement `Debug`/`PartialEq`/
`PartialOrd`.
