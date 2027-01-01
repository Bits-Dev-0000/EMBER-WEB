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
`Float`. Integer literals allow underscores and `0x` hex (`1_000`, `0xFF`);
float literals allow exponents (`1.5e2`). `%` works on `Int` and `Float`.
`-9223372036854775808` cannot be written as a literal because the lexer rejects
`9223372036854775808`; use `-9223372036854775807 - 1` instead. Single-quoted
character literals (`'a'`) are one-character `String` values.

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
variable`). For large text built in a loop, use the `std::string` buffer
(`buffer_new`, `buffer_push`, `buffer_to_string`); plain `+` copies the whole
text on every step. Small examples often just use `+`:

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

Parameters may have trailing default values, and concrete top-level functions
(and inherent methods) may be overloaded by parameter types:

```ember
fn greet(name: String, greeting: String = "Hello") -> String {
    return greeting + ", " + name
}

fn describe(x: Int) -> String { return "int" }
fn describe(x: String) -> String { return "text" }

fn main() {
    print(greet("Ember"))          // Hello, Ember
    print(describe(1))             // int
    print(describe("a"))           // text
}
```

- Defaults must come after all parameters without defaults. They are checked
  once in an empty scope: a default value cannot see caller locals or earlier
  parameters.
- Defaults are not supported on generic functions, generic methods, trait
  method declarations, or nested functions.
- A call picks the unique overload whose parameter count (including omitted
  defaults) and argument types match. If more than one matches, the call is
  `ambiguous call to overloaded function`. Duplicate parameter signatures are
  rejected, `main` cannot be overloaded, and an overloaded function name cannot
  be used as a value.
- Inherent methods may be overloaded by parameter types. A trait impl cannot
  define the same method name twice.

A `fn` declaration inside a block defines a local function. It becomes an
immutable binding holding a closure, may capture outer locals, and defaults to
returning `Unit` unless `-> Ret` is written. A nested function cannot call
itself and cannot have default parameters.

```ember
fn make_adder(n: Int) -> fn(Int) -> Int {
    fn inner(x: Int) -> Int {
        return x + n
    }
    return inner
}
```

A closure can also be written with `fn`:

```ember
let double = fn(x: Int) -> Int {
    return x * 2
}
```

A generic function can be used as a value when all of its type parameters are
written explicitly:

```ember
let as_int = id::<Int>
print(as_int(7))
```
Control flow consists of `if` / `else if` / `else`, `while`, `loop`, `for`,
and `match`. Conditions must be `Bool`. Braces are required. Statement blocks do
not produce values, so non-`Unit` functions return explicitly on every path; a
function with a non-`Unit` return type whose body can fall through is a type
error.

`if` can also be used as an expression. Each branch is a block whose final
expression is the branch value. Both branches must have the same type; a
missing `else` branch has type `Unit`.

```ember
let label = if n < 0 { "negative" } else if n == 0 { "zero" } else { "positive" }
let total = if ok {
    let base = 10
    base + 5
} else {
    0
}
```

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

`match` on an enum is exhaustive-checked: a missing variant with no wildcard or
binding arm is a compile error (`non-exhaustive \`match\`: missing ...`). Arms
after a catch-all arm (`_` or a binding) and duplicate arms that cover the same
variant again give `unreachable match arm` warnings.

Bare `return` (or `return` with no following expression) returns `Unit`; a
bare `return` may be written before `}`, `;`, or at the end of a block.
Statements are separated by newlines or `;`.

## The `?` operator

Postfix `?` unwraps a `Result<T, E>` or `Option<T>` value. On `Ok(v)` or
`Some(v)` it produces `v`; on `Err(e)` or `None` it returns early from the
enclosing function.

```ember
fn get(ok: Bool) -> Result<Int, String> {
    if ok {
        return Ok(7)
    }
    return Err("bad")
}

fn twice(ok: Bool) -> Result<Int, String> {
    let n = get(ok)?
    return Ok(n * 2)
}
```

- `?` on `Result<T, E>` requires the enclosing function to return a `Result`
  whose error type matches `E`; otherwise it reports `mismatched error type in
  \`?\`: expected ..., found ...`.
- `?` on `Option<T>` requires the enclosing function to return an `Option`.
- Using `?` on any other type reports `` `?` expects `Result` or `Option`,
  found ... ``.
- `?` consumes its operand. The unwrapped value is a fresh value.
- `?` works in functions and closures whose return type is `Result` or
  `Option`. It does not work in `main` (which returns `Unit`).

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
missing fields are type errors. Field shorthand is allowed: `Point { x, y }`
uses the locals `x` and `y`. Fields are read with `.field` and written with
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
...)`. Unqualified variant names resolve to the first enum in the program that
declares a variant with that name; use `Enum::Variant` (or, across modules,
`alias::Enum::Variant`) to disambiguate. Match is statement-only: missing
variants are a compile error unless a wildcard or binding arm is present.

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
an empty literal `[]` takes its type from context. Array indexing requires an
`Int` index and panics at run time when out of bounds. String indexing `s[i]`
returns a one-character `String` (`""` when out of range) and cannot be
assigned to. `len(xs)` returns the number of elements; `len(s)` on a `String`
counts characters. `push(xs, value)` appends to
a mutable local `var` array (not a captured or immutable binding).
### Tuples

```ember
fn main() {
    let t = (1, "hi", true)
    print(t.0)              // 1
    print(t.1)              // hi
    let (a, b) = (2, 3)
    print(a + b)            // 5
    match t {
        (x, y, z) => {
            print(x)
        }
    }
}
```

A tuple type is written `(T, U, ...)`. A tuple literal is `(expr, expr, ...)`;
a one-element tuple needs a trailing comma: `(x,)`. Elements are accessed with
zero-based indices: `t.0`. `let (a, b) = value` destructures a tuple. Tuple
patterns are supported in `match`. A tuple is copied only when all of its
elements are copyable.

`std::collections` adds copy-returning array helpers: `vec_contains`,
`vec_reverse`, `vec_pop`, `vec_insert`, `vec_remove`, `vec_slice`, `vec_sort`,
`vec_map`, and `vec_filter`.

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
arguments are inferred from the call/context, or written explicitly after the
function name with `::<...>` (for example `id::<Int>(x)` or
`pair::<Int, String>(a, b)`). The explicit list is checked for count and for
known types; a non-generic function called with explicit type arguments reports
`function \`f\` is not generic and takes no type arguments`. Trait bounds
(`<T: Show>`) are checked when a generic function is called: the concrete type
argument must have an `impl Trait for Type` block, otherwise the call reports
`type ... does not implement trait ...`. Unknown bound names and conflicting
trait impls are rejected. Generic `impl` blocks and generic methods are not
supported. Recursive struct or enum definitions are rejected. Generic struct
and enum declarations are validated even when unused, using placeholder `Int`
arguments. Generic function bodies are checked when the function is called;
an unused generic function body is not type-checked. Each call substitutes the
concrete type arguments, so trait and inherent method calls inside a generic
body resolve against the concrete type.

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
`Int`/`Float`/`String`, `- * /` on `Int`/`Float`, `%` on `Int`/`Float`, ordering on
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
| `send(ch, value)` | sends a value on a channel (waits when a bounded channel is full) |
| `recv(ch)` | blocks until a value is available and returns it |
| `close(ch)` | marks a channel closed; later `send` panics with `channel closed` |
| `channel_bounded(cap)` | creates a `Channel<T>` that holds at most `cap` values |
| `try_send(ch, value)` | non-blocking send; returns `Bool` (false when full or closed) |
| `try_recv(ch)` | non-blocking receive; returns `Option<T>` |
| `send_timeout(ch, value, ms)` | waits up to `ms` milliseconds for space; returns `Bool` |
| `recv_timeout(ch, ms)` | waits up to `ms` milliseconds for a value; returns `Option<T>` |
| `cancel(task)` | asks a task to stop (checked with `is_cancelled()`) |
| `is_cancelled()` | true when the current task was asked to stop |
| `is_finished(task)` | true after the task has completed |
| `await_timeout(task, ms)` | waits up to `ms` milliseconds; returns `Option<T>` |
| `detach(task)` | lets the task finish in the background |
| `scope_new()` | creates a structured-concurrency scope handle (`Int`) |
| `scope_attach(scope, task)` | adds a task to a scope |
| `scope_wait(scope)` | waits for every task attached to the scope |
| `scope_cancel(scope)` | cancels every task attached to the scope |
| `str(value)` | turns `Int`, `Float`, `Bool`, or `String` into a `String` |
| `to_int(float)` | truncates a `Float` to `Int` (values outside the `Int` range saturate) |
| `to_float(int)` | converts an `Int` to `Float` |
| `parse_int(text)` | parses decimal or `0x` hex text as `Option<Int>` |
| `parse_float(text)` | parses text as `Option<Float>` |
| `format_float(value, decimals)` | formats a `Float` with a fixed number of decimals |
| `assert(cond)` | panics with `assertion failed` when `cond` is `false` |
| `assert(cond, message)` | panics with `message` (a `String`) when `cond` is `false` |
| `clone(value)` | borrows `value` and returns an independent copy of the same type; rejects `Task` |

Built-in names cannot be redefined. `print` uses display formatting for
primitives and debug formatting for aggregates. `spawn`, `await`, channels,
task lifecycle, and structured-concurrency scopes are described in
[`CONCURRENCY.md`](CONCURRENCY.md). `assert` is used by `emberc test` and
`forge test`.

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
    print(m::add(1, 2))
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
`import std::process`, `import std::env`, `import std::sync`,
`import std::task`, and `import std::error`. See [`STDLIB.md`](STDLIB.md) for
every function.

Ember v0 intentionally omits: generic impls/methods, defaults on generic
functions, recursive nested functions, explicit borrow/lifetime syntax, user-defined `Copy`/`Clone`
traits (use the `clone(x)` built-in), field-level move tracking, full borrow
checking, multi-span diagnostics, tuples, range steps, `match` and loop
expressions, string methods, and implicit numeric conversions (use `str`,
`to_int`, and `to_float`; parse text with `parse_int` and `parse_float`;
`std::collections` has a String-to-String `hashmap_*` API).
`///` doc comments are read by the doc commands, not by the lexer. Structs/enums containing function-typed fields fail Rust's
derives because `Arc<dyn Fn>` does not implement `Debug`/`PartialEq`/
`PartialOrd`.
