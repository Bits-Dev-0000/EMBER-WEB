---
title: "13. Standard Library Modules"
description: "The ten embedded std:: modules: files, I/O, collections, strings, networking, time, processes, environment, shared state, and errors."
---

Ember ships ten standard-library modules embedded in `emberc`. They are ordinary Ember source files compiled by the real front end, so imports, ownership, and diagnostics work the same way as for your own modules. No files are needed on disk.

## How it works

```ember
import std::fs
import std::string as sf

fn main() {
    match fs::write_file("note.txt", "hello") {
        Ok(n) => { print(n) }
        Err(e) => { print(e) }
    }
    match fs::read_file("note.txt") {
        Ok(text) => { print(sf::upper(text)) }
        Err(e) => { print(e) }
    }
}
```

- `import std::fs` loads a module under the alias `fs`; `import std::fs as files` renames it. `import "std/fs.emb"` also works.
- The modules are: `std::fs` (file read, write, delete, directories), `std::io` (stdin/stdout helpers), `std::collections` (array helpers, `Map<K, V>`, `Set<T>`), `std::string` (search, split/join, case, substring, format), `std::net` (TCP and UDP), `std::time` (`Duration`, `Instant`, sleep, clock), `std::process` (run commands), `std::env` (environment variables and arguments), `std::sync` (mutexes and atomics), and `std::error` (error values and `Result` helpers).
- An unknown `std::` module is an import error that lists the available modules.
- The full function list is in the [standard library reference](/docs/ember/stdlib).

### Ownership rules

Module functions follow the normal language rules: parameters take values, so passing a `String`, array, struct, or enum moves it. Use `clone(x)` when the value is needed again, and pass `Copy` values (`Int`, `Bool`, network/sync handles) freely.

### Shared state and networking

`std::sync` shares `Int`/`Bool` state through `Int` handles (`mutex_new`, `atomic_new`, `atomic_add`, and friends). `std::net` returns `Int` handles for TCP listeners, connections, and UDP sockets. Handles are `Copy`, so they can be moved into `spawn` closures. Network calls block but do not hold the runtime handle lock, so separate tasks can use separate connections at the same time.

### Collections

`std::collections::Map<K, V>` and `Set<T>` are generic structs backed by arrays with insertion order and linear search. Build empty containers with a typed literal:

```ember
let m: collections::Map<String, Int> = collections::Map { keys: [], values: [] }
let m2 = collections::map_insert(m, "a", 1)
print(collections::map_get_or(clone(m2), "a", 0))
```

## Pros

- Common tasks (files, stdin, strings, collections, networking, time, processes, environment, shared counters, errors) need no hand-written runtime bindings.
- Modules are Ember source, so calls follow the normal type checker, ownership checker, and diagnostics.
- No external crates: generated programs stay standalone.

## Cons

- `Map` and `Set` are linear-search arrays, not hash tables.
- `std::sync` shares only `Int`/`Bool` state through handles, not arbitrary generic values.
- `std::io` has no buffered reader/writer handles, and `std::fs` has no open-file handle type; each call opens by path.
- `std::net` is blocking only: no timeouts, `select`, or non-blocking sockets.
- There is no `?` operator; errors are handled with `match` and `Result`/`Option`.

## Consistency implications

Because module functions take values, repeated use of a `String` or array needs `clone(x)`. Because handles are `Int` values, they cross task boundaries without channels. Because the modules are ordinary modules, their declarations are prefixed with the import alias when flattened.

## Effects

Use `std::fs` and `std::process` for tooling and file work, `std::string` for text handling, `std::collections` for quick key/value data, and `std::sync` with `spawn` for shared counters. Keep hot data in arrays or structs when linear `Map` lookup would be too slow.
