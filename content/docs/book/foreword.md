---
title: "Foreword"
description: "What Ember is, who this book is for, and how to read it."
---

This book is the guided, chapter-by-chapter path through **Ember** and **Forge**. Ember is a small statically typed programming language with mutable value semantics. Forge is the command-line toolchain that creates projects, drives the compiler, runs tests, formats sources, and manages packages.

The book mirrors the structure of a traditional programming-language book: getting started, common concepts, ownership, composite types, generics, traits, concurrency, testing, tooling, and reference appendices. Every chapter describes what Ember actually does today, not what a future version might do. Where the language has a sharp edge or a missing feature, the chapter says so.

## Who this book is for

- Newcomers who want to learn one language and its toolchain from installation to packages.
- Rust or C++ programmers who want to see how Ember reuses familiar syntax while making different trade-offs.
- Contributors who need a precise, honest map of the language, compiler, and Forge behaviour.

## How each chapter is written

Every chapter follows the same shape so you can compare topics:

- **How it works** explains the rules and the mechanism behind them.
- **Pros** lists the practical benefits of the design.
- **Cons** lists the costs, limits, and sharp edges.
- **Consistency implications** explains what the rule forces on other parts of the language or your code.
- **Effects** describes what changes in real programs, builds, and teams.

## What you need

To follow along you need `emberc` and `forge` on your `PATH`. You can download both directly from the [install guide](/install), or build them from source. `emberc` invokes `rustc` (Rust 1.85 or newer) when it compiles a program, so a Rust toolchain is required at run time even when you use the prebuilt archives.

## Where to go for details

The book teaches and explains. The reference material is available separately:

- [Ember language guide](/docs/ember/language) and [syntax reference](/docs/ember/syntax)
- [Ember type system](/docs/ember/type-system) and [memory model](/docs/ember/memory-model)
- [Forge CLI reference](/docs/forge/cli) and [manifest reference](/docs/forge/manifest)
- [Examples](/docs/ember/examples) with runnable `.emb` files

## Status

Ember 0.1.0 and Forge 0.1.0 are early releases. The language deliberately has no macros. Its standard library is a small set of embedded `std::` modules described in [Standard Library Modules](/docs/book/stdlib), and `Option<T>` and `Result<T, E>` are built-in enums rather than a full error-handling system. The final appendix, [Known Limits and Roadmap](/docs/book/known-limits), collects the remaining gaps in one place. Treat this book as a description of the current implementation, not a promise about a later one.
