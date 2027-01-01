---
title: "Standard library"
description: "The eleven embedded std:: modules: files, I/O, collections, strings, networking, time, processes, environment, shared state, tasks, and errors."
---

Ember 0.1.0 has eleven built-in standard modules. They are ordinary Ember source
files compiled by the real front end and embedded in `emberc`; you load them
with normal imports, and no files are needed on disk.

```ember
import std::fs
import std::string as sf

fn main() {
    match fs::write_file("note.txt", "hello") {
        Ok(n) => { print(n) }
        Err(e) => { print(e) }
    }
    print(sf::upper("ok"))
}
```

`import std::fs` loads the module under the default alias `fs`. Use
`import std::fs as files` to choose another alias. The path form
`import "std/fs.emb"` works too. An unknown `std::` module is an import error
that lists the available modules.

The modules call native `std_*` built-ins implemented in the embedded runtime.
Those built-ins are reserved names: user code cannot redefine them, and all
their arguments are borrowed. You normally call the module functions instead.

## Modules

### `std::fs`

| Function | Returns |
| --- | --- |
| `read_file(path)` | `Result<String, String>` |
| `write_file(path, content)` | `Result<Int, String>` (bytes written) |
| `append_file(path, content)` | `Result<Int, String>` |
| `delete_file(path)` | `Result<Bool, String>` |
| `exists(path)` | `Bool` |
| `is_dir(path)` | `Bool` |
| `is_file(path)` | `Bool` |
| `create_dir(path)` | `Result<Bool, String>` |
| `create_dir_all(path)` | `Result<Bool, String>` |
| `remove_dir(path)` | `Result<Bool, String>` |
| `remove_dir_all(path)` | `Result<Bool, String>` |
| `list_dir(path)` | `Result<[String], String>` (sorted names) |
| `copy_file(from, to)` | `Result<Bool, String>` |
| `rename(from, to)` | `Result<Bool, String>` |

### `std::io`

| Function | Returns |
| --- | --- |
| `read_line()` | `Option<String>` (without the newline, `None` at end of input) |
| `read_all()` | `String` (all remaining input) |
| `write(text)` | `Unit` (standard output, no newline, flushed) |
| `writeln(text)` | `Unit` (standard output with newline) |
| `eprintln(text)` | `Unit` (standard error with newline) |
| `prompt(text)` | `Option<String>` (writes `text`, then reads a line) |

### `std::collections`

Arrays are already the language's `Vec`. The module adds array helpers,
`Map<K, V>`, and `Set<T>`.

| Function | Returns |
| --- | --- |
| `vec_from(items)` | `[T]` (a copy) |
| `vec_push(items, value)` | `[T]` (copy with `value` appended) |
| `vec_len(items)` | `Int` |
| `vec_is_empty(items)` | `Bool` |
| `vec_get(items, index)` | `Option<T>` |
| `vec_contains(items, value)` | `Bool` |
| `vec_reverse(items)` | `[T]` |
| `vec_pop(items)` | `Option<T>` (last element, without changing the array) |
| `vec_insert(items, index, value)` | `[T]` (copy with `value` inserted; index clamped to 0..len) |
| `vec_remove(items, index)` | `[T]` (copy without the element at `index`) |
| `vec_slice(items, start, end)` | `[T]` (copy of `start..end`; bounds clamped) |
| `vec_sort(items)` | `[T]` (copy sorted ascending; element type needs `>`) |
| `vec_map(items, f)` | `[U]` (applies `fn(T) -> U` to each element) |
| `vec_filter(items, f)` | `[T]` (keeps elements where `fn(T) -> Bool` is true) |
| `map_insert(m, key, value)` | `Map<K, V>` (replaces an existing key) |
| `map_get(m, key)` | `Option<V>` |
| `map_get_or(m, key, default)` | `V` |
| `map_contains_key(m, key)` | `Bool` |
| `map_remove(m, key)` | `Map<K, V>` |
| `map_len(m)` | `Int` |
| `map_keys(m)` | `[K]` |
| `map_values(m)` | `[V]` |
| `set_insert(s, value)` | `Set<T>` (ignores duplicates) |
| `set_contains(s, value)` | `Bool` |
| `set_remove(s, value)` | `Set<T>` |
| `set_len(s)` | `Int` |
| `set_to_vec(s)` | `[T]` |
| `hashmap_new()` | `Int` (hash map handle, `Copy`) |
| `hashmap_set(handle, key, value)` | `Unit` (insert or replace) |
| `hashmap_get(handle, key)` | `Option<String>` |
| `hashmap_remove(handle, key)` | `Option<String>` (old value) |
| `hashmap_contains(handle, key)` | `Bool` |
| `hashmap_len(handle)` | `Int` |
| `hashmap_keys(handle)` | `[String]` (sorted) |
| `hashmap_values(handle)` | `[String]` (ordered by sorted key) |
| `hashmap_clear(handle)` | `Unit` |

`Map` keeps keys in insertion order and compares keys with `==` (linear
search). `Set` does the same for values. Create empty values with a typed
literal:

```ember
let m: collections::Map<String, Int> = collections::Map { keys: [], values: [] }
let s: collections::Set<Int> = collections::Set { items: [] }
```

`hashmap_*` is a runtime hash table with `String` keys and `String` values;
its handle is an `Int` (`Copy`) and can be shared across tasks. Use
`str(...)`, `parse_int(...)`, and `parse_float(...)` to store and read numbers
as text.

### `std::string`

| Function | Returns |
| --- | --- |
| `contains(s, sub)` | `Bool` |
| `starts_with(s, prefix)` | `Bool` |
| `ends_with(s, suffix)` | `Bool` |
| `split(s, sep)` | `[String]` (empty `sep` splits into characters) |
| `join(parts, sep)` | `String` |
| `replace(s, from, to)` | `String` |
| `trim(s)` | `String` |
| `upper(s)` | `String` |
| `lower(s)` | `String` |
| `index_of(s, sub)` | `Int` (character index, `-1` when missing) |
| `substring(s, start, end)` | `String` (character indices, `end` exclusive) |
| `char_at(s, index)` | `String` (one character, `""` when out of range) |
| `chars(s)` | `[String]` |
| `repeat(s, times)` | `String` |
| `format(template, args)` | `String` (replaces each `{}` with the next argument) |
| `is_empty(s)` | `Bool` |
| `buffer_new()` | `Int` (string buffer handle, `Copy`) |
| `buffer_push(handle, text)` | `Unit` (appends `text` without copying existing text) |
| `buffer_len(handle)` | `Int` (characters currently in the buffer) |
| `buffer_to_string(handle)` | `String` (copy of the content; buffer keeps its text) |
| `buffer_clear(handle)` | `Unit` (empties the buffer) |

`buffer_new()` returns a runtime string buffer handle (`Int`, `Copy`). Repeated `buffer_push` appends in place, so building large text in a loop does not copy the whole string after every step. Call `buffer_to_string` when the finished text is needed. Handles are shared across tasks like other runtime handles.

### `std::net`

Networking uses `Int` handles stored in a runtime registry. Handles are `Copy`,
so they can be moved into `spawn` closures.

| Function | Returns |
| --- | --- |
| `tcp_listen(addr)` | `Result<Int, String>` (`addr` like `"127.0.0.1:8080"`) |
| `tcp_accept(listener)` | `Option<Int>` (connection handle; `None` on error) |
| `tcp_connect(addr)` | `Result<Int, String>` |
| `tcp_send(conn, data)` | `Result<Int, String>` (bytes written) |
| `tcp_recv(conn, max_bytes)` | `Result<String, String>` (`""` at end of stream) |
| `tcp_close(conn)` | `Unit` (closes a connection or listener) |
| `tcp_peer_addr(conn)` | `String` |
| `udp_bind(addr)` | `Result<Int, String>` |
| `udp_send(socket, addr, data)` | `Result<Int, String>` |
| `udp_recv(socket, max_bytes)` | `Result<String, String>` (one datagram) |
| `udp_close(socket)` | `Unit` |
| `resolve(host)` | `Result<String, String>` (first IP address) |

TCP and UDP calls block. Use `spawn` for a server loop or for concurrent
connections; blocking network calls do not hold the handle-registry lock, so
other tasks can use their own connections at the same time.

### `std::time`

```ember
struct Duration { millis: Int }
impl Duration {
    fn as_millis(self) -> Int
    fn as_secs(self) -> Int
}
struct Instant { millis: Int }
impl Instant {
    fn as_millis(self) -> Int
}
```

| Function | Returns |
| --- | --- |
| `now_ms()` | `Int` (Unix epoch milliseconds) |
| `now_ns()` | `Int` (Unix epoch nanoseconds) |
| `monotonic_ms()` | `Int` (milliseconds since program start) |
| `sleep_ms(ms)` | `Unit` |
| `duration_ms(ms)` | `Duration` |
| `duration_secs(secs)` | `Duration` |
| `instant_now()` | `Instant` |
| `elapsed_since(start)` | `Duration` |
| `elapsed_ms(start_ms)` | `Int` |

### `std::process`

| Function | Returns |
| --- | --- |
| `run(command, args)` | `Result<Int, String>` (waits, returns exit code) |
| `output(command, args)` | `Result<String, String>` (standard output; error on non-zero exit) |
| `pid()` | `Int` |

### `std::env`

| Function | Returns |
| --- | --- |
| `get(name)` | `Option<String>` |
| `set(name, value)` | `Unit` |
| `remove(name)` | `Unit` |
| `vars()` | `[String]` (sorted `NAME=VALUE` strings) |
| `args()` | `[String]` (program path, then arguments) |
| `exit(code)` | `Unit` (stops the process) |
| `current_dir()` | `String` |
| `set_current_dir(path)` | `Result<Bool, String>` |

### `std::sync`

Shared state uses `Int` handles backed by runtime mutexes, atomics, reader-writer
locks, semaphores, and barriers. Handles are `Copy`, so they can be shared
across tasks.

| Function | Returns |
| --- | --- |
| `mutex_new(value)` | `Int` (handle) |
| `mutex_get(handle)` | `Int` |
| `mutex_set(handle, value)` | `Unit` |
| `mutex_add(handle, delta)` | `Int` (new value) |
| `atomic_new(value)` | `Int` (handle) |
| `atomic_load(handle)` | `Int` |
| `atomic_store(handle, value)` | `Unit` |
| `atomic_add(handle, delta)` | `Int` (new value) |
| `atomic_sub(handle, delta)` | `Int` (new value) |
| `atomic_cas(handle, expected, new_value)` | `Bool` (true when swapped) |
| `atomic_bool_new(value)` | `Int` (handle) |
| `atomic_bool_load(handle)` | `Bool` |
| `atomic_bool_store(handle, value)` | `Unit` |
| `rwlock_new(value)` | `Int` (handle) |
| `rwlock_get(handle)` | `Int` (shared read) |
| `rwlock_set(handle, value)` | `Unit` (exclusive write) |
| `rwlock_add(handle, delta)` | `Int` (new value) |
| `semaphore_new(permits)` | `Int` (handle) |
| `semaphore_acquire(handle)` | `Unit` (waits for one permit) |
| `semaphore_try_acquire(handle)` | `Bool` (false when no permit is free) |
| `semaphore_release(handle)` | `Unit` |
| `semaphore_available(handle)` | `Int` (free permits) |
| `barrier_new(count)` | `Int` (handle) |
| `barrier_wait(handle)` | `Unit` (waits until `count` tasks arrive) |

### `std::task`

Thread pool and structured-concurrency helpers. Pool and group handles are
`Int` values (`Copy`).

| Function | Returns |
| --- | --- |
| `pool_new(workers)` | `Int` (thread pool handle; at least 1 worker) |
| `pool_submit(pool, job)` | `Bool` (false when shut down; `job` is `fn() -> Unit`) |
| `pool_wait(pool)` | `Unit` (wait until all submitted jobs finish) |
| `pool_shutdown(pool)` | `Unit` (run queued jobs, stop workers, free the handle) |
| `group_new()` | `Int` (structured-concurrency scope handle) |
| `group_attach(group, task)` | `Unit` (adds a `Task<T>` to the group) |
| `group_wait(group)` | `Unit` (waits for every attached task) |
| `group_cancel(group)` | `Unit` (asks every attached task to stop) |
| `timeout(task, ms)` | `Option<T>` (`None` on timeout; task keeps running) |

See [`CONCURRENCY.md`](CONCURRENCY.md) for task cancellation, `is_finished`,
`detach`, bounded channels, non-blocking channel operations, and scopes.

### `std::error`

```ember
struct Error { message: String, code: Int }
impl Error {
    fn describe(self) -> String       // "message (code N)"
}
```

| Function | Returns |
| --- | --- |
| `new_error(message)` | `Error` (code 0) |
| `error_with_code(message, code)` | `Error` |
| `message(e)` | `String` |
| `code(e)` | `Int` |
| `to_string(e)` | `String` |
| `is_ok(result)` | `Bool` |
| `is_err(result)` | `Bool` |
| `unwrap_or(result, default)` | `T` |
| `ok_or(option, error)` | `Result<T, E>` |
| `and_then(value, fallback)` | `Result<T, E>` (`fallback` returned for `Err`) |

`std::error` builds on the built-in `Result<T, E>` and `Option<T>` enums.
Ember's `?` operator works on `Result` and `Option`; combine it with `match`
and these helpers.

## Ownership rules

Module functions follow the normal language rules: parameters take values, so
passing a `String`, array, struct, or enum **moves** it. Use `clone(x)` when
the same value is needed again, or use `Copy` values (`Int`, `Bool`, handles)
freely.

```ember
import std::fs
match fs::read_file(clone(path)) { ... }
match fs::read_file(path) { ... }  // last use: move is fine
```

## Limits

- `Map` and `Set` are ordered arrays with linear search, not hash tables;
  `hashmap_*` is a real hash table but takes `String` keys and `String` values
  only.
- `std::sync` shares `Int`/`Bool` state through handles, not arbitrary generic
  values.
- `std::task` pool jobs take no arguments and return `Unit`; scopes discard
  task results.
- `std::net` exposes blocking TCP/UDP operations only (no socket timeouts,
  `select`, or non-blocking sockets; `await_timeout`, `recv_timeout`, and
  `send_timeout` apply to tasks and channels).
- `std::io` reads stdin line by line or all at once; there is no buffered
  reader/writer handle type and no file handle type (use the `std::fs` helpers).
- `std::process` has no spawn/pipe/stdin streaming helpers.
- There are no custom traits for formatting or conversion; use `str`,
  `std::string::format`, and string concatenation with `+`.
