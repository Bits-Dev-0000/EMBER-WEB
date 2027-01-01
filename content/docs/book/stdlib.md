---
title: "8. Standard Library Modules"
description: "The eleven embedded std:: modules: files, I/O, collections, strings, networking, time, processes, environment, shared state, tasks, and errors."
---

Ember ships eleven standard-library modules embedded in `emberc`. They are ordinary Ember source files compiled by the real front end, so imports, ownership, and diagnostics work the same way as for your own modules. No files are needed on disk.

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
- The modules are: `std::fs` (file read, write, delete, directories), `std::io` (stdin/stdout helpers), `std::collections` (array helpers, `Map<K, V>`, `Set<T>`, `hashmap_*` String hash map), `std::string` (search, split/join, case, substring, format, string buffer), `std::net` (TCP and UDP), `std::time` (`Duration`, `Instant`, sleep, clock), `std::process` (run commands), `std::env` (environment variables and arguments), `std::sync` (mutexes, atomics, rwlocks, semaphores, barriers), `std::task` (thread pool and structured-concurrency groups), and `std::error` (error values and `Result` helpers).
- An unknown `std::` module is an import error that lists the available modules.
- The full function list is in the [standard library reference](/docs/ember/stdlib).

### Ownership rules

Module functions follow the normal language rules: parameters take values, so passing a `String`, array, struct, or enum moves it. Use `clone(x)` when the value is needed again, and pass `Copy` values (`Int`, `Bool`, network/sync handles) freely.

### Shared state and networking

`std::sync` shares `Int`/`Bool` state through `Int` handles (`mutex_new`, `atomic_new`, `rwlock_new`, `semaphore_new`, `barrier_new`, and friends). `std::net` returns `Int` handles for TCP listeners, connections, and UDP sockets. `std::task` returns `Int` handles for thread pools and structured-concurrency groups. Handles are `Copy`, so they can be moved into `spawn` closures. Network calls block but do not hold the runtime handle lock, so separate tasks can use separate connections at the same time.

### Strings

`std::string` also provides a string buffer for building large text without repeated copies. `buffer_new()` returns an `Int` (`Copy`) handle, `buffer_push(handle, text)` appends in place, `buffer_len(handle)` counts characters, `buffer_to_string(handle)` copies the content out, and `buffer_clear(handle)` empties it. A plain `+` copies the whole string on every step, so use the buffer in hot loops.

```ember
import std::string as sf

fn main() {
    let buf = sf::buffer_new()
    var i = 0
    while i < 3 {
        sf::buffer_push(buf, sf::repeat("ab", 2))
        i = i + 1
    }
    print(sf::buffer_len(buf))        // 12
    print(sf::buffer_to_string(buf))  // abababababab
    sf::buffer_clear(buf)
}
```

### Collections

`std::collections` has copy-returning array helpers (`vec_from`, `vec_push`, `vec_len`, `vec_is_empty`, `vec_get`, `vec_contains`, `vec_reverse`, `vec_pop`, `vec_insert`, `vec_remove`, `vec_slice`, `vec_sort`, `vec_map`, `vec_filter`), plus generic `Map<K, V>` and `Set<T>` structs backed by arrays with insertion order and linear search. Build empty containers with a typed literal:

```ember
let m: collections::Map<String, Int> = collections::Map { keys: [], values: [] }
let m2 = collections::map_insert(m, "a", 1)
print(collections::map_get_or(clone(m2), "a", 0))
```

`std::collections` also has a runtime hash table with `String` keys and values: `hashmap_new()`, `hashmap_set`, `hashmap_get`, `hashmap_remove`, `hashmap_contains`, `hashmap_len`, `hashmap_keys`, `hashmap_values`, and `hashmap_clear`. The handle is an `Int` (`Copy`) and can be shared across tasks.

```ember
let h = collections::hashmap_new()
collections::hashmap_set(h, "a", "1")
print(collections::hashmap_get(h, "a"))
```

## Pros

- Common tasks (files, stdin, strings, collections, networking, time, processes, environment, shared counters, thread pools, structured task groups, errors) need no hand-written runtime bindings.
- Modules are Ember source, so calls follow the normal type checker, ownership checker, and diagnostics.
- No external crates: generated programs stay standalone.

## Cons

- `Map` and `Set` are linear-search arrays, not hash tables; `hashmap_*` is a real hash table but takes `String` keys and values only. `vec_*` helpers return copies, not in-place changes.
- `std::sync` shares only `Int`/`Bool` state through handles, not arbitrary generic values.
- `std::task` pool jobs take no arguments and return `Unit`; task groups discard task results, so send results through a channel or `std::sync` handle. There is no `select` over channels.
- `std::io` has no buffered reader/writer handles, and `std::fs` has no open-file handle type; each call opens by path.
- `std::net` is blocking only: it has no socket timeouts, `select`, or non-blocking sockets. Task and channel timeouts (`await_timeout`, `recv_timeout`, `send_timeout`) are separate.
- `?` works on `Result` and `Option`; errors are also handled with `match` and `Result`/`Option` helpers.

## Consistency implications

Because module functions take values, repeated use of a `String` or array needs `clone(x)`. Because handles are `Int` values, they cross task boundaries without channels. Because the modules are ordinary modules, their declarations are prefixed with the import alias when flattened.

## Effects

Use `std::fs` and `std::process` for tooling and file work, `std::string` for text handling, `std::collections` for quick key/value data, `std::sync` with `spawn` for shared counters, and `std::task` for thread pools and task groups. Use `hashmap_*` for `String`-keyed lookups, and keep hot data in arrays or structs when linear `Map` lookup would be too slow.
