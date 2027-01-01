---
title: "Ember overview"
description: "Highlights, language at a glance, build steps, CLI usage, examples, and current limits."
---

Ember is a small, statically typed programming language with **mutable value
semantics (MVS)**. It looks like a compact Rust-flavoured script, checks types
and value usage before running, and compiles to a native executable through a
Rust backend.

```ember
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn main() {
    let user = "Developer"
    print(greet(user))
}
```

```console
$ emberc run examples/hello/main.emb
Hello, Developer
```

## Highlights

- **Primitive and composite types**: `Int` (64-bit signed), `Float` (64-bit
  IEEE), `Bool`, `String`, `Unit`, arrays `[T]`, structs, and enums.
- **Static type inference** for locals; parameter and return types are written
  down, and recursion / forward references work because all signatures are
  collected before bodies are checked.
- **Mutable value semantics**: values behave like independent copies, but
  `String`, arrays, structs, enums, and tasks are not `Copy`. Consuming one
  moves it; using it again is a compile-time error. `print`/`len`/comparison
  operands borrow; a field or index read borrows its base, but consuming the
  non-`Copy` result in move mode moves the root value.
- **Generics, traits, and operator overloading**: generic functions/structs/
  enums are monomorphized per concrete use; user traits and `impl` blocks
  define methods; trait bounds on generics are checked at call sites; impl
  signatures and missing methods are validated; duplicate trait impls are
  rejected; built-in operator traits (`Add`, `Sub`, `Mul`, `Div`, `Rem`, `Eq`,
  `Ord`) overload operators on user types.
- **Built-in `Option` and `Result` enums**: `Option<T> { Some(T), None }` and
  `Result<T, E> { Ok(T), Err(E) }` are available without declaring them (a
  user-declared enum with the same name wins).
- **Copy opt-in**: `impl Copy for Foo {}` makes a struct or enum copyable.
- **Tuples**: `(Int, String)` values with element access `t.0`, destructuring
  `let (a, b) = t`, and tuple patterns in `match`. A tuple is copyable only
  when all of its elements are copyable.
- **Generic impls and methods**: `impl<T> Foo<T> { fn get(self) -> T { ... } }` and generic methods are supported.
- **Modules**: `pub`, `mod`, `use`, and `export` are accepted for layout; inline `mod { ... }` blocks flatten into the current module.
- **Closures and function values**: `|x: Int| -> Int { ... }` values with the
  type `fn(Int) -> Int`; functions can be passed, stored, and spawned. Nested
  `fn` declarations become local closure bindings (non-recursive). A closure
  can also be written as `fn(x: Int) -> Int { ... }`, and a generic function
  can be used as a value with explicit type arguments (`id::<Int>`).
- **Default parameters, overloading, and expression `if`**: trailing defaults
  (`fn greet(name: String, greeting: String = "Hello")`), overloading of
  concrete functions and inherent methods by parameter types, and
  expression-style `let x = if cond { 1 } else { 2 }`.
- **Pattern matching**: `match` accepts any scrutinee with variant, binding,
  `_`, and nested variant patterns; missing enum variants are compile errors
  and unreachable arms are warnings.
- **Multi-file modules**: `import "path/to/module.emb"` or
  `import a::b` with optional `as alias`.
- **Standard library modules**: eleven embedded modules loaded with
  `import std::fs` (also `io`, `collections`, `string`, `net`, `time`,
  `process`, `env`, `sync`, `task`, `error`). See [`docs/STDLIB.md`](docs/STDLIB.md).
- **Concurrency**: tasks from `spawn(f, args...)` with `await`, `await_timeout`,
  `detach`, `cancel`, `is_finished`, and `is_cancelled`; typed unbounded and
  bounded channels (`channel`, `channel_bounded`, `send`, `recv`, `try_send`,
  `try_recv`, `send_timeout`, `recv_timeout`, `close`); structured-concurrency
  scopes (`scope_new`, `scope_attach`, `scope_wait`, `scope_cancel`); a thread
  pool and mutex/atomic/rwlock/semaphore/barrier handles in `std::sync` and
  `std::task`. See [`docs/CONCURRENCY.md`](docs/CONCURRENCY.md).
- **Colored diagnostics**: `error[phase]` messages with `file:line:column`
  locations, source snippets with a `^` caret, `= help:` suggestions, and ANSI
  color on interactive terminals and opt-in/opt-out environment variables.
- **Native output**: the compiler emits standalone Rust and invokes `rustc`
  to produce an executable. The runtime is embedded in the generated file, so
  no Ember runtime library is needed at run time.
- **No external crates**: the workspace builds offline with only the Rust
  standard library.
- **No semicolons required**: statements end at a newline or `;`.

## Language at a glance

```ember
fn fib(n: Int) -> Int {
    if n < 2 {
        return n
    }
    return fib(n - 1) + fib(n - 2)
}

fn exclaim(text: String, times: Int) -> String {
    var result = text
    var i = 0
    while i < times {
        result = result + "!"
        i = i + 1
    }
    return result
}

fn main() {
    let greeting = "Hello, Ember"
    print(greeting)
    print(exclaim(greeting, 1))
    print(fib(10))
}
```

| Feature | Syntax |
| --- | --- |
| Functions | `fn name(a: Int, b: Int = 2) -> Int { ... }` (`->` omitted or `Unit` means no value; overloads by parameter types; nested `fn` is a local closure binding) |
| Bindings | `let x = 1` (immutable), `var x = 1` (mutable), optional `: Type` |
| Assignment | `x = x + 1` (`var` variables), `s.f = v`, `arr[i] = v` |
| Composite types | `struct Point { x: Int, y: Int }`, `enum Opt<T> { Some(T), None }`, `[Int]` / `Array<Int>` |
| Methods / traits | `trait Show { fn show(self) -> String }`, `impl Show for Point { ... }`, inherent `impl Point { ... }` |
| Generics | `fn wrap<T>(x: T) -> Box<T> { ... }`; bounds `fn show<T: Show>(x: T)` |
| Built-in enums | `Option<T>` (`Some`, `None`), `Result<T, E>` (`Ok`, `Err`) |
| Closures / functions | `let f = \|x: Int\| -> Int { return x * 2 }; f(21)`; type `fn(Int) -> Int` |
| Match | `match opt { Opt::Some(v) => { print(v) } Opt::None => { } }`; a missing variant is a compile error |
| Imports | `import "lib/math.emb" as m`, `import geo::vec`, `import std::fs` |
| Concurrency | `let t = spawn(f, 1, 2)`, `await(t)`; `let c = channel_bounded(4)`, `send(c, v)`, `recv(c)`, `try_send(c, v)`, `try_recv(c)`, `close(c)`; `cancel(t)`, `await_timeout(t, 100)`, `scope_new()` / `scope_attach` / `scope_wait` |
| Control flow | `if` / `else if` / `else` (statement or expression with branch values), `while cond { ... }`, `loop { ... }`, `for i in a..b { ... }`, `for x in array { ... }`, `break`, `continue` |
| Returns | `return expr`, bare `return`, `return` with nothing for `Unit` |
| Built-ins | `print`, `print_debug`, `len`, `push`, `spawn`, `await`, `channel`, `channel_bounded`, `send`, `recv`, `close`, `try_send`, `try_recv`, `send_timeout`, `recv_timeout`, `cancel`, `is_cancelled`, `is_finished`, `await_timeout`, `detach`, `scope_new`, `scope_attach`, `scope_wait`, `scope_cancel`, `str`, `to_int`, `to_float`, `parse_int`, `parse_float`, `format_float`, `assert`, `clone` |
| Operators | `+ - * / %`, `== != < <= > >=`, `&& \|\| !`, unary `-`; overloadable via operator traits |
| Comments | `// line`, `/// doc line` (read by `emberc doc` and `forge doc`), `/* block */` |

Full details live in [`docs/`](docs/):

- [`docs/LANGUAGE.md`](docs/LANGUAGE.md) — concepts, values, errors, limitations
- [`docs/SYNTAX.md`](docs/SYNTAX.md) — lexical rules, grammar, precedence
- [`docs/TYPE_SYSTEM.md`](docs/TYPE_SYSTEM.md) — types, inference, generics, traits, operators
- [`docs/MEMORY_MODEL.md`](docs/MEMORY_MODEL.md) — moves, borrows, loops
- [`docs/CONCURRENCY.md`](docs/CONCURRENCY.md) — tasks, channels, runtime behavior
- [`docs/COMPILER.md`](docs/COMPILER.md) — pipeline, modules, crates, CLI, testing
- [`docs/STDLIB.md`](docs/STDLIB.md) — standard library modules (`std::fs`, `std::io`, `std::collections`, `std::string`, `std::net`, `std::time`, `std::process`, `std::env`, `std::sync`, `std::task`, `std::error`)

## Compiler pipeline

```
source (.emb)
  → module loader    (imports flattened; aliases prefix declarations)
  → ember-lexer      tokens
  → ember-parser     surface AST (ember-ast)
  → ember-typeck     typed IR (ember-ast::typed), monomorphization
  → ember-ownership  flow-sensitive move checking
  → ember-codegen    Rust source (embeds ember-runtime)
  → rustc            native executable
```

The `emberc` driver in `crates/ember-compiler` runs the whole pipeline.
Semantic phases stop before code generation: a program with an import, type,
or ownership error never reaches `rustc`.

## Building

Prerequisites: a Rust toolchain (`cargo` and `rustc`, edition 2021) available
on `PATH`. The compiler invokes `rustc` at run time to build Ember programs.

```console
$ cargo build --workspace
$ cargo test --workspace
```

To build an optimized compiler binary:

```console
$ cargo build --release -p ember-compiler
$ ./target/release/emberc --help
```

If `rustc` is not on `PATH`, set `EMBER_RUSTC` to the full path of the
`rustc` executable. Otherwise `emberc` checks `PATH`, then `~/.cargo/bin`.

## Using `emberc`

```console
$ emberc build <file.emb> [-o <output>]   # compile to a native executable
$ emberc run <file.emb>                   # compile, run, and clean up
$ emberc check <file.emb>                 # parse, type-check, ownership-check
$ emberc emit-rust <file.emb>             # print the generated Rust source
$ emberc --version                        # print emberc <version>
```

- `build` writes `<file>.exe` on Windows and `<file>` (extension removed) on
  Unix unless `-o`/`--output` is given. Imports are resolved relative to the
  input file.
- `build` and `run` are incremental: compiled executables are cached by a
  fingerprint of the generated Rust, compiler version, and `rustc` binary.
  When the fingerprint matches, `rustc` is skipped and the cached binary is
  reused. The cache lives in `EMBER_CACHE_DIR` if set, otherwise
  `%LOCALAPPDATA%\emberc\cache` on Windows or `$XDG_CACHE_HOME/emberc` /
  `~/.cache/emberc` elsewhere.
- `run` compiles into the system temporary directory, runs the program, and
  deletes the temporary executable afterwards. The program's exit code is
  returned.
- `check` prints nothing and exits `0` on success.
- Exit codes: `0` success, `1` program/compiler error, `2` command-line usage
  error.

Error messages include the phase and source location:

```text
error[ownership]: use of moved value `user`
  --> line 7, column 13
```

Diagnostics are colored when stderr is an interactive terminal. Set
`EMBER_COLOR=always` (or `1`) to force color and `EMBER_COLOR=never` (or `0`)
or `NO_COLOR` (non-empty) to suppress it.

## Examples

| Example | What it shows | Expected output |
| --- | --- | --- |
| `examples/hello/main.emb` | functions, `String` concatenation, `print` | `Hello, Developer` |
| `examples/basics/main.emb` | recursion, `if`, `while`, `var`, string building, moves | six lines, ending in `fib works` |
| `examples/types/main.emb` | primitives, literals, precedence, logic, escapes, shadowing | primitive values and debug forms |
| `examples/control_flow/main.emb` | `if`/`else if`, `while`, recursion, loop flags | grade, Fibonacci, GCD, pair search |
| `examples/loops/main.emb` | `for` over a range and an array, `loop`, `break`, `continue` | `0`, `1`, `2`, `6`, `4` |
| `examples/match/main.emb` | enum patterns, bindings, wildcards, nested variants | shape descriptions and extracted values |
| `examples/composites/main.emb` | structs, enums, arrays, nested assignment, generic composites | field values and debug forms |
| `examples/generics/main.emb` | generic functions, structs, enums, inferred type arguments | generic values and unwraps |
| `examples/traits/main.emb` | traits, inherent methods, `Self`, bounds, receivers | `point`, `5`, `50`, `a rect` |
| `examples/operators/main.emb` | `Add`/`Sub`/`Mul`/`Eq`/`Ord` operator overloading | vector arithmetic and comparisons |
| `examples/closures/main.emb` | block-bodied closures, captures, higher-order functions | `15`, `42`, `7`, `10` |
| `examples/concurrency/main.emb` | `spawn`/`await`, channels, `send`/`recv` | task results and channel messages |
| `examples/modules/main.emb` | multi-file imports, aliases, cross-module types and traits | `5`, `10`, `point`, `7`, `20` |
| `examples/memory/main.emb` | Copy vs non-Copy, moves, borrows, reassignment | `10`, `got temp`, `12`, `4` |
| `examples/fizzbuzz/main.emb` | `while`, `%`, else-if chain | FizzBuzz for `1..15` |

```console
$ emberc run examples/hello/main.emb
$ emberc run examples/basics/main.emb
$ emberc run examples/modules/main.emb
```

See [`examples/README.md`](examples/README.md) for the full index, output
highlights, and a syntax quick reference.

## Repository layout

```
Cargo.toml, Cargo.lock     workspace manifest and lockfile
crates/
  ember-ast/               spans, diagnostics, surface AST, typed IR
  ember-lexer/             tokenizer
  ember-parser/            recursive-descent parser
  ember-typeck/            signatures, inference, generics, traits, methods
  ember-ownership/         move/borrow analysis (MVS)
  ember-codegen/           typed IR → Rust source
  ember-runtime/           print/collection/concurrency runtime (embedded)
  ember-compiler/          module loader, driver library, emberc CLI, e2e tests
examples/                  runnable example programs and syntax index
  README.md                example index, output highlights, quick reference
  hello/main.emb           smallest program
  basics/main.emb          control flow and recursion tour
  types/ control_flow/ match/ composites/ generics/ traits/ operators/
  closures/ concurrency/ memory/ fizzbuzz/
  modules/                 multi-file imports (lib/math.emb, geo/vec.emb)
docs/                      language and compiler documentation
```

Each compiler crate has unit tests next to its implementation. End-to-end
tests live in `crates/ember-compiler/tests/e2e.rs`; they compile and run the
examples, check diagnostics via the CLI, and verify exit codes. (There is no
separate top-level `tests/` directory.)

## Forge toolchain

The sibling [Forge](https://github.com/Bits-Dev-0000/FORGE) repository (`forge`) is the project/package CLI
for Ember. Its `forge check`, `forge build`, and `forge run` commands find and
invoke `emberc` (via `EMBERC`, `PATH`, next to `forge`, or a sibling
`EMBER/target/{release,debug}` directory). Build `emberc` first:

```console
$ cargo build --release -p ember-compiler
$ emberc build examples/hello/main.emb -o hello
```

Using `forge` from an Ember project then compiles with `emberc` and writes the
executable to `target/<optimization>/<name>` (`.exe` on Windows). Set `EMBERC`
to the full path of `emberc.exe` if it is not on `PATH`.

## VS Code extension

A local VS Code extension for `.emb` files lives in [`editors/vscode/`](editors/vscode).
It contributes:

- Language id `ember` for `.emb` files with line/block comments, brackets,
  auto-closing pairs, and indentation rules.
- A TextMate grammar (`syntaxes/ember.tmLanguage.json`) highlighting keywords,
  built-in types/builtins, strings/escapes, numbers, comments, operators, and
  types.
- Light/dark `.emb` file icons (`icons/ember-light.svg`, `icons/ember-dark.svg`).

For the `vscode-icons` theme, the `.emb` association uses a custom icon at
`%APPDATA%\Code\User\vsicons-custom-icons\file_type_ember.svg` configured via
`vsicons.associations.files` in `settings.json`. Run **Icons: Apply Icons
Customization** from the command palette, then reload the window.

Install the extension without packaging:

```powershell
$dest = Join-Path $env:USERPROFILE '.vscode\extensions\ember-lang-0.1.0'
Copy-Item editors\vscode $dest -Recurse -Force
```

Then run **Developer: Reload Window** in VS Code and open any `.emb` file.
If another file icon theme is active, `.emb` files use the language icon only
when that theme has no icon overriding `.emb`; the syntax colors apply either
way.

## Status and limitations

Ember is a v0 language and implementation. Notable intentional limits:

- **Trait bounds** (`<T: Show>`) are validated and checked at generic call
  sites; generic bodies are monomorphized per concrete type, so trait method
  calls work for each concrete instantiation. **Generic impls and generic
  methods** are not supported.
- **Generic function bodies** are checked when called, per concrete
  instantiation; unused generic struct and enum declarations are validated
  with placeholder `Int` types.
- **`match` is exhaustiveness-checked**: a missing enum variant is a compile
  error and unreachable arms are warnings. Pattern matching is statement-only
  and arm bodies are blocks, not expressions.
- **Explicit generic arguments** are supported on generic function calls
  (`id::<Int>(x)`, `pair::<Int, String>(a, b)`); when omitted, type arguments
  are inferred from the arguments. Type argument counts and types are checked.
- **`?` error propagation** works on `Result<T, E>` and `Option<T>`. It
  unwraps `Ok`/`Some` or returns early on `Err`/`None`. The enclosing function
  must return `Result` (with the same error type) or `Option` respectively.
- **No explicit borrow/lifetime syntax**: none. Ownership is inferred by the
  flow-sensitive pass; there are no `&`, `ref`, or lifetime annotations.
  Shadowing (`let x = 1` then `let x = "text"`) is allowed.
- **No tuples or user `Copy`/`Clone`**. `std::collections` has a
  string-to-string hash map handle API. Structs/enums containing function-typed
  fields fail Rust's derives (`Fn` fields are known broken).
- **Closures are block-bodied only** (no expression-bodied closures). A
  parenthesized expression supports `.field`, `.method(...)`, and `[index]`,
  but `(f)(args)` is not a call form; a closure literal has no direct postfix
  chain and must be bound before calling or accessing fields.
- **`Int` minimum literal**: `9223372036854775808` is rejected by the lexer,
  so `-9223372036854775808` cannot be written as a literal; use
  `-9223372036854775807 - 1`.
- **`Float`/`String` values** cannot be used where an `Int` is required;
  there is no implicit numeric conversion. Use `str`, `to_int`, `to_float`,
  `parse_int`, `parse_float`, and `format_float` for conversions and
  formatting; integer and float literals allow underscores, `0x` hex, and
  exponents, and `%` works on `Int` and `Float`.
- **External crates or LLVM backend**: generated code is compiled by `rustc`.
- **No `for`-else, range step, or iterators**: `for` supports only `a..b`
  (b excluded) and arrays.

## License

Licensed under the Apache License, Version 2.0. See [`LICENSE`](LICENSE).
