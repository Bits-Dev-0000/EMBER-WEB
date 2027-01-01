---
title: "Appendix A: Keywords and Syntax"
description: "Reserved words, identifiers, literals, comments, and statement separation."
---

This appendix collects the lexical rules of Ember in one place.

## Keywords

These words are reserved and cannot be used as identifiers or type names:

```text
fn  let  var  return  if  else  while  loop  for  break  continue
true  false  struct  enum  match  impl  trait  import
```

`as`, `in`, and `self` are **contextual**: they are lexed as ordinary identifiers and recognized only in their positions (import alias, `for` loop, trait impl, method receiver or struct field). `for` is a keyword; `impl Trait for Type` still parses because the parser expects it there. Type names such as `Int`, `Float`, `Bool`, `String`, `Unit`, `Array`, `Fn`, `Channel`, `Task`, and `Self`, plus the builtin function names (`print`, `print_debug`, `len`, `push`, `spawn`, `await`, `channel`, `send`, `recv`, `close`, `str`, `to_int`, `to_float`, `assert`) and `main`, are ordinary identifiers with special meaning during type checking.

## Identifiers

An identifier starts with an ASCII letter (`A`–`Z`, `a`–`z`) or `_`, and continues with ASCII letters, digits, or `_`. Non-ASCII characters are not allowed. A lone `_` is a legal identifier; in patterns a bare `_` is the wildcard.

## Literals

- **Integers:** decimal digits or `0x`/`0X` hexadecimal, parsed as 64-bit signed `Int`. Underscores are allowed between digits (`1_000`, `0xFF_FF`). No octal/binary, no suffixes, no sign in the literal. The largest literal is `9223372036854775807`; write the minimum as `-9223372036854775807 - 1`. Leading zeros are decimal (`007` is `7`).
- **Floats:** digits, a dot, and digits (`1.5`, `0.0`), or digits with an exponent (`1e5`, `2.5E-1`). Underscores are allowed (`1_000.5`). No `.5`, no `1.`, no suffix.
- **Strings:** double-quoted and single-line. Escapes: `\n`, `\t`, `\r`, `\\`, `\"`, `\0`. Any other escape is an error. There are no raw, byte, or multiline strings. Single-quoted character literals (`'a'`, `'\n'`) are one-character `String` values.
- **Booleans:** `true` and `false` are keyword literals of type `Bool`.
- **Number boundary:** a number may not be followed directly by a letter or digit (`123abc` and `1.5x` are errors). Underscores inside a literal are allowed (`12_3` is `123`).

## Comments

- `// ...` runs to the end of the line.
- `/* ... */` may span lines and does **not** nest: the first `*/` closes it. An unterminated block comment is a lex error.
- Comments are treated as whitespace. A comment does not end a statement by itself; statement separation depends on the line of the next real token.

## Statement separation

- Statements end at a newline or `;`.
- A trailing token on the same line after a statement is a parse error unless it is `}` or end of file.
- An expression continues across a line break only when the line ends with an operator or an open parenthesis. A continuation line that starts with an operator is not joined to the previous line.
- `return` followed by a newline is a bare return.
- `else` may appear on a later line than the closing brace of the `if` block.

## Punctuation and rejected characters

Operators and punctuation include `( ) { } [ ] , : ; . :: ? -> =>`, arithmetic, comparison, and logic operators, `|` for closures, `&` only as part of `&&`. `?` is a postfix operator on `Result`/`Option` values (`x?`); `::<` starts an explicit type argument list on a generic function call. A lone `&` is a lex error with the hint `did you mean &&?`. Characters such as `@`, `#`, and `$` are lex errors; `'` starts a character literal.

## Pros

- The rule set is small and can be documented on one page.
- Newline-based statements keep code readable without semicolon noise.

## Cons

- Strict line-continuation rules reject many layouts that work in other languages.
- No non-ASCII identifiers, no octal/binary literals, no string interpolation.
- A lone `&` is a lex error, so Rust borrow habits produce immediate syntax failures. Rust's turbofish spelling `::<...>` works only on generic function calls, and the `?` operator works only on `Result`/`Option`.

## Consistency implications

The parser relies on newlines for statement boundaries, which is why trailing tokens and leading-operator continuations are errors. Number literals have no sign, which is why the minimum `Int` needs an expression. Contextual keywords mean `as`, `for`, and `self` remain usable as variable names outside their positions.

## Effects

Format expressions so operators end lines, not start them. Write large integers in decimal without separators. Keep strings on one line and spell escapes explicitly. Use `/* */` only when it contains no `*/`.
