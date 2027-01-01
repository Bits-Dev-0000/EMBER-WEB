---
title: "1.2 Your First Ember Program"
description: "Write, compile, and run a standalone .emb file with emberc."
---

This chapter writes a single `.emb` file, compiles it, and runs the result without Forge.

## How it works

Create a file named `hello.emb`:

```ember
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn main() {
    let user = "Developer"
    print(greet(user))
}
```

Run it with the compiler:

```console
$ emberc run hello.emb
Hello, Developer
```

`emberc run` compiles the file to a temporary executable and runs it, returning the child program's exit code. To keep the executable, use `emberc build`:

```console
$ emberc build hello.emb
$ emberc build hello.emb -o hello-bin
```

Without `-o`, the output replaces `.emb` with `.exe` on Windows and strips the extension on Unix. `emberc build` does not create missing parent directories for the output path.

You can also check types without producing a binary, or inspect the generated Rust:

```console
$ emberc check hello.emb
$ emberc emit-rust hello.emb
```

## How the program executes

- `fn greet(name: String) -> String` declares a function with written parameter and return types.
- `"Hello, " + name` concatenates two `String` values and returns a new `String`.
- `fn main()` is the entry point. It has no parameters and returns `Unit`.
- `let user = "Developer"` binds an immutable value.
- `print(greet(user))` calls `print`. The argument is a `String`. `print` borrows its argument instead of consuming it.

## Pros

- One file and one command produce a native executable.
- `emberc check` and `emberc emit-rust` let you inspect the pipeline before running.
- Diagnostics name the failing phase and the exact line and column.

## Cons

- `emberc build` and `emberc run` cache compiled executables and skip `rustc` when generated Rust, compiler version, and `rustc` are unchanged.
- `emberc build` will not create parent directories.
- The output executable depends on nothing from Ember at run time, but compiling still requires a Rust toolchain.

## Consistency implications

Because `"Hello, " + name` produces a new `String`, `greet` owns the returned value and the caller receives it. `print` borrows that temporary value, so it is consumed exactly once. `let user` is immutable; use `var` if you want to reassign it later.

## Effects

You can now run any single-file program in the book: save it as `name.emb`, then run `emberc run name.emb`. For multi-file programs, imports are relative to the importing file. For repeatable builds, formatting, and tests, continue to the Forge chapter.
