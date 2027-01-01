---
title: "7. Modules and Files"
description: "import declarations, separate files, name rewriting, and cycle rejection."
---

Ember has no module declaration syntax. A file is a module, and other files pull it in with `import`.

## How it works

Commands:

```ember
import "lib/math.emb" as m
import geo::vec
import std::string as text
```

- `import "path/to/file.emb" as alias` loads a file relative to the importing file.
- `import a::b` resolves the path form to a `.emb` file and uses the last segment (`b`) as the alias unless `as` names another one.
- Imported declarations are called with `alias::name(...)`, for example `m::add(1, 2)` or `vec::manhattan_distance(3, 4)`.
- The alias prefixes declarations when the module is flattened into one program.

Example layout from `examples/modules`:

```console
examples/modules/
  main.emb
  geo/vec.emb
  lib/math.emb
```

```ember
// main.emb
import "lib/math.emb" as m
import geo::vec

fn main() {
    print(m::add(1, 2))
    print(vec::manhattan_distance(3, 4))
}
```

### Loading rules

- Paths are resolved relative to the importing file, not the project root.
- Each canonical file is loaded once, under the first alias that reached it.
- Import cycles are rejected during the import phase.
- Imports run before type checking; a failed import stops compilation at the first error.
- `pub`, `mod`, `use`, and `export` are accepted for module layout, but visibility is not enforced and file modules are not loaded; inline `mod { ... }` blocks flatten into the current module.
- `import std::fs` (or `import "std/fs.emb"`) loads a built-in standard-library module instead of a file; see the [standard library chapter](/docs/book/stdlib).

### Multiple files and types

Imported structs, enums, and traits are referenced through the alias, for example `m::Point` or `vec::Vec2`. Method and trait implementations in imported files stay attached to their types.

## Pros

- Imports are explicit, relative, and easy to trace.
- Loading each file once avoids duplicate definitions.
- Cycle rejection keeps module graphs acyclic, which makes reasoning straightforward.

## Cons

- Aliases are mandatory at call sites even for frequent helpers.
- Inline `mod name { ... }` blocks are supported and flatten into the current module. File-level `mod name;` is accepted but does not load a file.
- `pub`, `use`, and `export` are accepted; visibility and re-export semantics are not enforced.
- Error diagnostics carry one span each; the CLI snippet shows only that line.

## Consistency implications

Because each file is inlined and its declarations prefixed with the first alias, a type's identity depends on the first import path that reached its file. Always import the same file through the same path to avoid surprises. Generic functions and types declared in modules monomorphize the same way as local ones.

## Effects

Keep modules small and acyclic. Use a clear directory layout (`geo/vec.emb`, `lib/math.emb`) and import with `as` aliases when the default alias is unclear. Put shared helpers in files that do not import back into their callers. For package-level dependencies, run `forge install` and import installed modules by package name, such as `import rand::lib as rand` (see [Packages and Toolchain](/docs/book/packages-toolchain)).
