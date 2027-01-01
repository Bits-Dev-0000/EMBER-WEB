---
title: "Memory model"
description: "Mutable value semantics: Copy vs non-Copy, moves, borrows, and control-flow merging."
---

Ember uses **mutable value semantics (MVS)**: values behave like independent
copies, not shared references. There is no `&`, `ref`, pointer, or lifetime
syntax. The compiler infers where a value is consumed and where it is only
read, and rejects use of a consumed non-`Copy` value.

Implementation: `crates/ember-ownership/src/lib.rs`. Code generation that
matches these rules lives in `crates/ember-codegen/src/lib.rs`; runtime value
types live in `crates/ember-runtime/src/lib.rs`.

## Copy and non-Copy types

| Type | `Copy`? | Behaviour on use |
| --- | --- | --- |
| `Int`, `Float`, `Bool`, `Unit` | yes | copied; original stays usable |
| `Channel<T>` | yes | shared handle; copied on use |
| `fn(...) -> ...` | yes | shared reference-counted closure/function |
| `String` | **no** | moved when consumed |
| `[T]` / `Array<T>` | **no** | moved when consumed |
| any `struct` | **no** | moved when consumed |
| any `enum` | **no** | moved when consumed |
| `Task<T>` | **no** | moved when awaited or consumed |

Only a local variable or parameter can be moved. Literals such as `"!"` are
temporaries and are never tracked. Copy-typed locals are never invalidated by
any expression. There is no user-defined `Copy` or `Clone` trait.

Consuming a non-`Copy` value in a move context marks its local as moved; any
later move or borrow of that local is an error:

```ember
let user = "Developer"
let a = user          // moves `user`
let b = user          // error[ownership]: use of moved value `user`
```

The ownership pass reports exactly one message, in phase `ownership`:
`use of moved value \`<name>\``.

## Move and borrow contexts

Every expression is checked in one of two modes:

- **Move** — the value is consumed. A non-`Copy` local reference is marked
  moved; using an already-moved local is an error.
- **Borrow** — the value is only observed. A moved local is still an error, but
  the local stays live afterwards. Nested expressions are checked in appropriate
  modes; borrowing a root never moves it.

What each construct does:

- **`let` / `var` initializer** — the initializer is checked in Move mode; the
  new binding then becomes live. Reassigning an existing binding checks the
  right-hand side in Move mode; assigning to a variable also makes it live
  again (clearing a moved mark), since it now holds a fresh value.
- **`return`** — the returned expression is checked in Move mode, then the
  current path is marked terminated (it cannot fall through). Later statements
  in the same block are still checked in that state; `if`/`match`/`while`
  merging uses the terminated flag to decide which branch states affect code
  after the construct.
- **Expression statements** — checked in Move mode; the resulting value is
  discarded.
- **Assignment targets** — for `x = rhs`, the RHS is checked in Move mode and
  the root variable is cleared from the moved set. For `obj.field = rhs` and
  `arr[i] = rhs`, the base (and index) are checked in Borrow mode and the RHS
  in Move mode; the target write itself does not move or revive other locals.
- **Struct literals, enum constructors, array literals** — element/field
  expressions are checked in Move mode.
- **Field and index reads** — the base (and index) are checked in Borrow mode.
  If the read itself is used in Move mode and its result type is non-`Copy`,
  the root local of the base is marked moved. A borrow-mode read never moves
  the root. For example, `let s = p.name` moves `p` if `name` is `String`,
  while `print(p.name)` only borrows.
- **Unary and binary operators** — operands are Borrow mode by default.
  `String + String` consumes its operands when the operator expression itself
  is evaluated in Move mode (for example `result = result + "!"` moves
  `result` before assigning the fresh string back). Overloaded operator
  methods receive borrowed operands, so user-defined operators do not move
  their operands.
- **Function calls** — arguments to user functions and local function values
  are checked in Move mode; a function parameter is a fresh live local. Calls
  through a local function value additionally check the callee local itself
  (it must not be moved) but do not move it.
- **Closures** — creating a closure checks the body against a fresh state with
  its parameters live, and records the captured outer locals. A captured outer
  local must be live at the closure's creation point; capturing does not move
  the outer binding. Any use of a captured local inside the closure is checked
  in the closure's state. Captured non-`Copy` values are cloned when read by
  generated code, so closures behave as values even though captures are
  semantically borrowed at creation.
- **`match`** — the scrutinee is checked in Borrow mode. Each arm starts from
  the incoming state with its pattern bindings live and is checked
  independently; arm states are then merged.
- **`?`** — the operand is checked in Move mode. The unwrapped value is a
  fresh live value; the early `Err`/`None` return path ends the current path
  like `return`.

### Built-in functions and ownership

| Built-in | Argument modes |
| --- | --- |
| `print`, `print_debug`, `len` | all arguments Borrow |
| `parse_int(text)`, `parse_float(text)`, `format_float(value, decimals)` | all arguments Borrow |
| `push(xs, x)` | `xs` Borrow, `x` Move |
| `spawn(f, args...)` | all arguments Move |
| `await(t)`, `await_timeout(t, ms)`, `detach(t)`, `channel()` | arguments Move (none for `channel`) |
| `cancel(t)`, `is_finished(t)` | `t` Borrow |
| `send(ch, x)`, `try_send(ch, x)`, `send_timeout(ch, x, ms)` | `ch` Borrow, `x` Move |
| `recv(ch)`, `try_recv(ch)`, `recv_timeout(ch, ms)`, `close(ch)` | `ch` Borrow |
| `channel_bounded(cap)` | `cap` Borrow (an `Int`) |
| `scope_new()` | no arguments |
| `scope_attach(scope, task)` | `scope` Borrow, `task` Move |
| `scope_wait(scope)`, `scope_cancel(scope)` | `scope` Borrow |

So `print(s)` and `len(s)` leave a `String` (or array) usable; `push(xs, x)`
keeps `xs` usable but consumes `x` if it is non-`Copy`; `send(ch, s)` consumes
`s`; and `spawn(f, x)` consumes `x` (which is moved into the new task).

## Control-flow merging

The analysis is path-sensitive for `if` and `match` and uses a fixpoint for
`while`:

- **`if`** — the condition is checked in Borrow mode. Each branch starts from
  the state before the `if` (with its `terminated` flag reset for branch
  entry) and is checked separately; a missing `else` is an empty, non-
  terminated branch. If both branches terminate, the result takes the
  intersection of moved sets and stays terminated. If only one terminates, the
  surviving branch's state is used and the path can continue. If neither
  terminates, the moved sets are unioned. If the `if` itself was on an already
  terminated path, that flag is preserved.
- **`while`** — the condition is checked in Borrow mode. The body is analyzed
  repeatedly until the moved set reaches a fixpoint; diagnostics are reported
  only from the final pass so a single error is not duplicated. Moves made in
  a body that can fall through are merged into the state after the loop; a body
  that always returns has no back edge. A `while` loop never marks the
  enclosing path terminated, even if the body returns.
- **`match`** — the scrutinee is checked in Borrow mode; each arm is checked
  from the incoming state with its bindings live; arms merge like `if`
  branches (both terminated, one terminated, or union), preserving an incoming
  dead flag.

Because moves inside branches are merged this way, moving a value in one arm
of an `if`/`match` makes it unusable after the merge unless that arm
terminated (e.g. via `return`):

```ember
let s = "hello"
if cond {
    print(s)
} else {
    let taken = s      // moves `s` on this path
    print(taken)
}
// error: use of moved value `s` (moved on the else path)
```

## Fields, arrays, and root moves

When a field or array element read produces a non-`Copy` value and is consumed,
ownership marks the root local as moved:

```ember
struct Holder {
    name: String,
}

let h = Holder { name: "x" }
let n = h.name          // moves `h`
print(h)                // error: use of moved value `h`
```

Reading through a borrow position (`print(h.name)`, `len(arr)`, `arr[i]` used as
a borrow, or overloaded operators) keeps the root live. Copying out a `Copy`
field (`let n = h.count`) never moves `h`. Pushing into an array only requires
the array local itself to be mutable and not captured; element moves are
tracked as described above.

### `for`, `loop`, `break`, and `continue`

- **`for` over `a..b`** checks both bounds in Borrow mode. The loop variable
  is a fresh immutable local (type `Int`) on every iteration.
- **`for` over an array** checks the array in Borrow mode once, so the array
  stays live after the loop. The loop variable gets the element type and a
  fresh value on every iteration (generated code iterates over a clone).
- **`loop`** is analyzed like `while true`: the body runs to a fixpoint and
  moves that can reach the next iteration are merged into the loop head.
- **`break` and `continue`** end the current path like `return`. Moves made
  before them still count in the loop merge; code after a loop does not see
  moves from a path that always breaks or returns.

## Closures and captures

Closures clone non-`Copy` captures on read in generated code
(`let v_cap = v_cap.clone();` before constructing the closure and
`.clone()` when reading the captured local). Capturing a moved local is an
ownership error at the closure expression, and attempting to assign to a
captured variable is a type error (`cannot assign to captured variable`).
Because closures capture by value snapshot for non-`Copy` types, mutations of
the outer variable after closure creation are not observed by the closure.

There is no explicit lifetime system; captured values are kept alive by the
closure itself (reference-counted in generated code for function values).
Cycles involving closures are not collected specially.

## Tasks and channels

`spawn(f, args...)` consumes the arguments and produces a non-`Copy` `Task<T>`.
`await(t)`, `await_timeout(t, ms)`, and `detach(t)` consume the task, so using
`t` again after one of them is an ownership error. `cancel(t)` and
`is_finished(t)` only borrow it. `Channel<T>` is a `Copy` shared handle:
sending, receiving, and closing borrow the handle, so the same channel can be
used repeatedly (and cloned into tasks without moving the original handle).
`scope_attach(scope, task)` borrows the `Int` scope handle and moves the task
into the scope. Closing, cancellation, and scope behavior are described in
[`CONCURRENCY.md`](CONCURRENCY.md).

## Runtime and codegen correspondence

The generated Rust preserves these semantics:

- Non-`Copy` values are cloned at borrow/read boundaries where needed to keep
  value semantics (`Borrow` expressions emit the inner expression with
  `.clone()` for non-`Copy` types; field/index reads clone in value contexts;
  `match` moves the scrutinee; captured variables are cloned).
- `clone(x)` is an explicit copy: the ownership pass borrows `x` (so it stays
  usable), and codegen emits `(x).clone()`. `clone` rejects `Task` values.
- `String + String` emits a fresh concatenated `String`; assignment to a
  variable replaces the old binding. `std::string` string buffers
  (`buffer_new`/`buffer_push`/`buffer_to_string`) append in place through a
  `Copy` `Int` handle and avoid copying the whole string on each step.
- Arrays are `Vec<T>`, structs/enums derive `Clone`, `Debug`, `PartialEq`, and
  `PartialOrd`; function values are `Arc<dyn Fn(...) -> ... + Send + Sync>`.
- `Channel<T>` wraps `Arc<Mutex<...>>` (queue plus condition variables) and is
  cloned by handle; `Task<T>` is consumed by `join` and panics if cloned or
  awaited twice.
- `push` is emitted as `push(&mut place, value)`, so its first argument must be
  a mutable local place.

## Known memory-model limits

- There is no explicit borrow syntax, lifetime syntax, or user-defined
  `Copy`/`Clone`; all non-`Copy` movement is inferred by this pass.
- A field/index read in Move mode marks the whole root local moved, not just
  the accessed field/element, so partial moves are not tracked (no field-level
  move tracking).
- The ownership pass tracks moved locals per control-flow path (branches merge
  moved sets; loops require moved values to be reassigned), but it is not a
  full borrow checker: there is no mutable aliasing analysis and closures do
  not track mutable borrows.
- Writing through a field or index does not revive or re-mark the root; only
  the base/index liveness is checked, and the write itself does not change the
  root's moved state.
- Captured non-`Copy` values are cloned on read, not shared mutably; assigning
  to captured variables is rejected.
- Structs/enums containing function-typed fields (`Arc<dyn Fn>`) fail Rust's
  `Debug`/`PartialEq`/`PartialOrd` derives.
- `Task<T>` cannot be cloned; `clone(task)` and capturing a `Task` in a
  closure are type errors. The runtime clone guard (`Task values cannot be
  cloned`) remains as a backstop.
