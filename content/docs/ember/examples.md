---
title: "Examples"
description: "Runnable example index, expected output highlights, and a syntax quick reference."
---

Every example is a complete program whose entry point is `main.emb`. Run or
type-check any of them from the repository root:

```console
$ emberc run examples/hello/main.emb
$ emberc check examples/hello/main.emb
```

Run the whole set in PowerShell:

```powershell
Get-ChildItem examples -Directory | ForEach-Object {
    & .\target\debug\emberc.exe run "examples\$($_.Name)\main.emb"
}
```

Inline comments in each source file show the expected values or explain the
semantics being demonstrated.

## Index

| Example | What it shows | Output highlights |
| --- | --- | --- |
| [`hello/main.emb`](hello/main.emb) | smallest program: function, `String` concatenation, `print` | `Hello, Developer` |
| [`basics/main.emb`](basics/main.emb) | recursion, `if`, `while`, `var`, moves | six lines, ending in `fib works` |
| [`types/main.emb`](types/main.emb) | primitives, literals, precedence, short-circuit logic, escapes, shadowing, `print_debug` | `42`, `14`, `false`, `one`, debug forms |
| [`control_flow/main.emb`](control_flow/main.emb) | `if`/`else if`/`else`, `while`, recursion, loop flags, array indexing | grade `C`, `55`, `6`, `304`, `-1` |
| [`loops/main.emb`](loops/main.emb) | `for` over a range and an array, `loop`, `break`, `continue` | `0`, `1`, `2`, `6`, `4` |
| [`match/main.emb`](match/main.emb) | enum patterns, bindings, wildcards, nested variants, plain bindings | shape descriptions, `9`, `0`, `7` |
| [`composites/main.emb`](composites/main.emb) | structs, enums, arrays, nested field/index assignment, generic composites | `north`, `99`, `Point { x: 7, y: 8 }` |
| [`generics/main.emb`](generics/main.emb) | generic functions, structs, enums, inference, monomorphization | `7`, `text`, `yes`, `5` |
| [`traits/main.emb`](traits/main.emb) | traits, inherent methods, `Self`, generic bounds, method receivers | `point`, `5`, `50`, `a rect` |
| [`operators/main.emb`](operators/main.emb) | operator overloading via `Add`, `Sub`, `Mul`, `Eq`, `Ord` | vector arithmetic and comparisons |
| [`closures/main.emb`](closures/main.emb) | block-bodied closures, captures, higher-order functions, returned closures | `15`, `42`, `7`, `value!`, `10` |
| [`concurrency/main.emb`](concurrency/main.emb) | `spawn`/`await`, `channel`/`send`/`recv`, shared channel handles | `81`, `105`, messages `1 2 3` and `hello world` |
| [`modules/main.emb`](modules/main.emb) | multi-file imports, aliases, module types, methods, traits, enums | `5`, `10`, `point`, `negative`, `7`, `20` |
| [`memory/main.emb`](memory/main.emb) | Copy vs non-Copy, moves, borrows from `print`/`len`, reassignment | `10`, `got temp`, `12`, `4` |
| [`fizzbuzz/main.emb`](fizzbuzz/main.emb) | classic FizzBuzz with `while`, `%`, and an else-if chain | `1` through `FizzBuzz` |

The multi-file example lives in `modules/main.emb` with
`modules/lib/math.emb` and `modules/geo/vec.emb`; run it via its `main.emb`.

## Syntax quick reference

```ember
// Functions and bindings
fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn main() {
    let fixed = 1          // immutable binding
    var count = 0          // mutable binding
    count = add(count, 2)

    // Control flow (if/else, while, for, loop)
    while count < 4 {
        if count == 3 {
            count = 4
        } else {
            count = count + 1
        }
    }

    // Arrays, structs, enums
    var xs: [Int] = [1, 2]
    push(xs, 3)
    print(len(xs))

    var p = Point { x: 1, y: 2 }
    p.x = 5                // requires a `var` root binding
    print(p.sum())         // method call borrows the receiver
}

// Structs, enums, methods, traits
struct Point { x: Int, y: Int }

impl Point {
    fn sum(self) -> Int {
        return self.x + self.y
    }
}

enum Opt<T> { Some(T), None }

trait Show {
    fn show(self) -> String
}

impl Show for Point {
    fn show(self) -> String {
        return "point"
    }
}

// Pattern matching is a statement; has no literal patterns or exhaustiveness check
match value {
    Opt::Some(v) => { print(v) }
    Opt::None => { }
}

// Closures are block-bodied values of type `fn(A) -> R`
let add_one = |n: Int| -> Int {
    return n + 1
}
print(add_one(4))

// Generic functions infer type arguments at the call site
fn id<T>(x: T) -> T {
    return x
}

// Tasks and typed channels
let ch: Channel<Int> = channel()
let t = spawn(|| -> Int {
    send(ch, 1)
    return 0
})
let _ = await(t)
print(recv(ch))

// Multi-file module imports
import "lib/math.emb" as m
import geo::vec
print(m::add(1, 2))
print(vec::manhattan_distance(3, 4))
```

## Language documentation

- [`../docs/SYNTAX.md`](../docs/SYNTAX.md) — grammar, literals, statements,
  patterns, operator precedence.
- [`../docs/LANGUAGE.md`](../docs/LANGUAGE.md) — complete feature tour.
- [`../docs/TYPE_SYSTEM.md`](../docs/TYPE_SYSTEM.md) — types, generics, traits,
  operators, closures.
- [`../docs/MEMORY_MODEL.md`](../docs/MEMORY_MODEL.md) — Copy vs non-Copy,
  moves and borrows.
- [`../docs/CONCURRENCY.md`](../docs/CONCURRENCY.md) — tasks and channels.
- [`../docs/COMPILER.md`](../docs/COMPILER.md) — CLI, imports, diagnostics.
