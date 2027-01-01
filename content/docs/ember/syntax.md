---
title: "Syntax reference"
description: "Lexical rules, grammar, precedence, and statement and error rules."
---

This document describes the lexical rules and grammar accepted by the
current lexer and parser. Implementation: `crates/ember-lexer/src/lib.rs` and
`crates/ember-parser/src/lib.rs`.

## Source text

A source file is UTF-8 text with any mix of `\n`, `\r\n`, and `\r` line
endings. Lines and columns used in diagnostics are 1-based. Whitespace is
spaces, tabs, carriage returns, and newlines; it separates tokens and is
otherwise ignored. The lexer does not emit newline tokens.

## Comments

- `// ...` runs to the end of the line (the newline is not consumed by the
  comment, but is ordinary whitespace).
- `/* ... */` is a block comment and may span lines. Block comments do **not**
  nest: the first `*/` closes the comment.
- An unterminated block comment is a lex error.

Comments are treated as whitespace. A comment does not end a statement by
itself; statement separation depends on the line of the next real token.

## Identifiers and keywords

An identifier starts with an ASCII letter (`A`–`Z`, `a`–`z`) or `_` and
continues with ASCII letters, digits, or `_`. Non-ASCII characters are not
allowed in identifiers. A single `_` is a legal identifier; in patterns a bare
`_` is the wildcard.

Keywords, which cannot be used as identifiers or type names:

```text
fn  let  var  return  if  else  while  loop  for  break  continue
true  false  struct  enum  match  impl  trait  import
```

`as`, `in`, and `self` are contextual: they are lexed as ordinary identifiers
and recognized only in their specific positions (import alias, `for` loop, trait
impl or method parameter/struct field). `for` is a real keyword; `impl Trait
for Type` still parses because the parser expects the keyword there. The type
names `Int`, `Float`, `Bool`, `String`, `Unit`, `Array`, `Fn`, `Channel`,
`Task`, and `Self` are ordinary identifiers resolved during type checking, not
keywords. The built-in function names (`print`, `print_debug`, `len`, `push`,
`spawn`, `await`, `channel`, `send`, `recv`, `close`, `channel_bounded`,
`try_send`, `try_recv`, `send_timeout`, `recv_timeout`, `cancel`,
`is_cancelled`, `is_finished`, `await_timeout`, `detach`, `scope_new`,
`scope_attach`, `scope_wait`, `scope_cancel`, `str`, `to_int`, `to_float`,
`parse_int`, `parse_float`, `format_float`, `assert`, `clone`) and `main` are
also ordinary identifiers with special
meaning in type checking.

## Literals

### Integers

An integer literal is decimal digits or a `0x`/`0X` hexadecimal form, parsed
as `i64`. Underscores are allowed between digits (`1_000`, `0xFF_FF`). There are
no signs in literals (`-1` is unary `-` applied to `1`), no octal/binary forms,
and no suffixes.

- `9223372036854775807` is the largest literal (`i64::MAX`).
- `9223372036854775808` is a lex error (`integer literal ... is out of range
  for Int (64-bit signed)`). Because the sign is a separate token,
  `-9223372036854775808` cannot be written with a literal; write
  `-9223372036854775807 - 1`.
- Leading zeros are permitted and read as decimal (`007` is `7`).

### Floats

A float literal is digits, a `.`, and digits (`1.5`, `0.0`), or digits with an
exponent (`1e5`, `2.5E-1`); underscores are allowed (`1_000.5`, `1e1_0`). The
text is parsed by Rust's `f64` parser. There is no leading-dot form (`.5`), no
trailing-dot form (`1.`), and no type suffix. `1.5f` is rejected.

### Character literals

A single-quoted literal like `'a'` or `'\n'` is a one-character `String`; Ember
has no separate `Char` type. It must contain exactly one character or escape
(`'\n'`, `'\t'`, `'\r'`, `'\\'`, `'\''`, `'\"'`, `'\0'`).

### Strings

A string literal is double-quoted and must stay on one line:

```ember
"Hello, Ember"
"tab:\there\nnewline"
"quote: \" backslash: \\ nul: \0"
```

Supported escapes are exactly:

| Escape | Produces |
| --- | --- |
| `\n` | newline (U+000A) |
| `\t` | tab (U+0009) |
| `\r` | carriage return (U+000D) |
| `\\` | backslash |
| `\"` | double quote |
| `\0` | NUL (U+0000) |

- A raw newline inside a string is an error (`unterminated string literal
  (newline in string)`), as is reaching end of file before the closing `"`.
- Any other escape (for example `\x`, `\u{...}`, `\'`) is an error (`invalid
  escape sequence ...`).
- There are no raw strings, byte strings, or multiline string forms.
  Single-quoted character literals (`'a'`) are described above; they produce a
  one-character `String`.

### Booleans

`true` and `false` are keyword literals of type `Bool`.

### Number boundary rule

Immediately after lexing a number (integer or float), the next character may
not be an ASCII letter or digit. If it is, the lexer reports `invalid number
literal: unexpected ... after digits`. This rejects `123abc` and `1.5x`.
Underscores inside the literal are allowed (`12_3` is `123`); a letter after
an underscore is still an error.

## Operators and punctuation

```text
(  )  {  }  [  ]  ,  :  ;  .  ..  ::  ?  ->  =>
+  -  *  /  %
=  ==  !=  <  >  <=  >=  !  &&  ||  |  &
```

Longest-match applies: `::`, `..`, `->`, `=>`, `==`, `!=`, `<=`, `>=`, `&&`,
`||`, `<=` etc. are single tokens. `..` is valid only in a `for` header
(`a..b`); `1..3` outside `for` is a parse error. `||` is also the empty closure parameter list;
there is no separate token for `| |` (two `|` tokens are accepted the same
way). A lone `&` is a lex error with the hint `unexpected character \`&\` (did
you mean \`&&\`?)`. All other characters outside identifiers, literals,
comments, and the tokens above (for example `@`, `#`, `$`) are lex
errors `unexpected character \`<c>\`` with no hint. There is no `&` borrow
operator. `?` is a postfix operator on `Result`/`Option` values (`x?`). `'`
starts a character literal.

## Grammar

The grammar is shown in EBNF with `{ x }` meaning zero or more and `[ x ]`
meaning optional. `IDENT`, `INT`, `FLOAT`, `STR` are the tokens above;
`qualified_name` is `IDENT { "::" IDENT }`.

```ebnf
program     = { ";" | top_item } ;
top_item    = import_decl | fn_decl | struct_decl | enum_decl
            | trait_decl | impl_decl ;

import_decl = "import" ( STR | qualified_name ) [ "as" IDENT ] ;

fn_decl     = "fn" qualified_name [ generics ] "(" [ params ] ")"
              [ "->" type ] block ;
generics    = "<" generic_param { "," generic_param } [ "," ] ">" ;
generic_param = IDENT [ ":" IDENT { "+" IDENT } ] ;
params      = param { "," param } [ "," ] ;
param       = ( IDENT ":" type [ "=" expr ] ) | "self" ;

struct_decl = "struct" IDENT [ generics ] "{" { field } "}" ;
field       = IDENT ":" type ;
enum_decl   = "enum" IDENT [ generics ] "{" { variant } "}" ;
variant     = IDENT [ "(" [ type { "," type } [ "," ] ] ")" ] ;

trait_decl  = "trait" IDENT "{" { trait_method } "}" ;
trait_method = "fn" IDENT "(" [ params ] ")" [ "->" type ] [ ";" ] ;

impl_decl   = "impl" qualified_name [ "for" qualified_name ]
              [ "<" ... ">" ] "{" { fn_decl } "}" ;

type        = "[" type "]"
            | "fn" "(" [ type { "," type } [ "," ] ] ")" [ "->" type ]
            | qualified_name [ "<" [ type { "," type } [ "," ] ] ">" ] ;

block       = "{" { stmt } "}" ;
value_block = "{" { stmt } [ expr ] "}" ;   // final expression is the block value

stmt        = let_stmt
            | fn_decl
            | return_stmt
            | if_stmt
            | while_stmt
            | loop_stmt
            | for_stmt
            | "break"
            | "continue"
            | match_stmt
            | assign_or_expr_stmt ;

let_stmt    = ( "let" | "var" ) IDENT [ ":" type ] "=" expr ;
return_stmt = "return" [ expr ] ;
if_stmt     = "if" expr block [ "else" ( block | if_stmt ) ] ;
while_stmt  = "while" expr block ;
loop_stmt   = "loop" block ;
for_stmt    = "for" IDENT "in" expr [ ".." expr ] block ;
match_stmt  = "match" expr "{" { match_arm } "}" ;
match_arm   = pattern "=>" block ;
assign_or_expr_stmt = expr [ "=" expr ] ;

expr        = or_expr ;
or_expr     = and_expr { "||" and_expr } ;
and_expr    = equality { "&&" equality } ;
equality    = comparison { ( "==" | "!=" ) comparison } ;
comparison  = additive { ( "<" | ">" | "<=" | ">=" ) additive } ;
additive    = term { ( "+" | "-" ) term } ;
term        = unary { ( "*" | "/" | "%" ) unary } ;
unary       = ( "-" | "!" ) unary | postfix ;
postfix     = primary { "." IDENT [ "(" [ args ] ")" ] | "[" expr "]" | "?" } ;
primary     = INT | FLOAT | STR | "true" | "false"
            | qualified_name [ "::" "<" [ type { "," type } [ "," ] ] ">" ]
              "(" [ args ] ")"
            | qualified_name "{" [ struct_fields ] "}"   // only type-like names
            | qualified_name
            | "[" [ expr { "," expr } [ "," ] ] "]"
            | if_expr
            | fn_closure
            | closure
            | tuple
            | "(" expr ")" ;
tuple       = "(" expr "," [ expr { "," expr } [ "," ] ] ")" ;
fn_closure  = "fn" "(" [ params ] ")" [ "->" type ] block ;
if_expr     = "if" expr value_block
              [ "else" ( value_block | if_expr ) ] ;
args        = expr { "," expr } [ "," ] ;
struct_fields = IDENT ":" expr { "," | newline } ... ;
closure     = ( "|" [ closure_params ] "|" | "||" )
              [ "->" type ] block ;
closure_params = IDENT ":" type { "," IDENT ":" type } [ "," ] ;
```

### Notes on items

- **Top-level items**: `fn`, `struct`, `enum`, `trait`, `impl`, and `import`.
  Extra `;` tokens between items are skipped. Any other token at top level is
  a parse error `expected \`fn\` to start a function, found ...`.
- **Qualified names** are accepted for function declaration names, method
  declaration names, `impl` target/trait names, type expressions, calls,
  variables, patterns, and import module paths. Struct, enum, trait, field,
  variant, parameter, and closure parameter names are plain identifiers.
- **Explicit generic call arguments** use `::<...>` after the function name:
  `id::<Int>(x)` or `alias::wrap::<String>(x)`. `::<` starts the type argument
  list and must be followed by `(`. Explicit type arguments on a non-generic
  function, builtin, local function value, or enum variant are type errors.
- **`?`** is a postfix operator (`expr?`). It unwraps `Result`/`Option` and
  returns early on `Err`/`None`. See [`TYPE_SYSTEM.md`](TYPE_SYSTEM.md).
- **Generics** are allowed on functions, structs, and enums. A generic parameter
  is an identifier with optional `: Trait + Trait2` bounds; bounds are
  validated against known traits and enforced on generic function calls.
  Traits themselves cannot declare generics. Impl headers accept and skip an
  optional `<...>` generic argument list; generic impls are not supported by
  type checking.
- **Traits** contain method signatures only: `fn name(params) [-> type]`, no
  body. Newlines, `;`, and `,` may separate/terminate signatures.
- **Impls** have the form `impl [Trait for] Type { fn ... }`; an inherent impl
  (no `for`) is allowed. Bodies contain only function declarations (methods),
  with `;`/`,` skipped.
- **Imports** are top-level only. `import "lib/math.emb"` or
  `import "lib/math"` names a file path (with or without `.emb`); `import
  geo::vec` names a module path (loaded as `geo/vec.emb`). An optional
  `as alias` renames the module. `import std::fs` (or `import "std/fs.emb"`)
  loads a built-in standard-library module instead of a file; see
  [`STDLIB.md`](STDLIB.md). See [`COMPILER.md`](COMPILER.md) for module
  resolution and scope rules.
- **Struct/enum fields and variants** are separated by commas or newlines;
  trailing commas are accepted. Enum variant field type lists are
  comma-separated (newlines are not a separator inside the parentheses).

### Notes on statements and expressions

- **Declarations are statements.** `let`, `var`, `return`, `if`, `while`,
  `loop`, `for`, and `match` produce no value usable in an expression.
  Exception: an `if` in expression position (for example after `=`, `return`,
  or inside a call argument) is an expression-style `if`. Each branch is a
  value block whose final unassigned expression is the branch value. A branch
  with no final expression has type `Unit`, as does a missing `else` branch.
  Expression-style `if` chains `else if` and supports postfix operators.
- **Default parameters** use `name: Type = expr` after a colon-typed parameter.
  Defaults must be trailing (no parameter without a default may follow one).
  They are parsed for functions, methods, and trait method declarations;
  closures do not accept defaults. Type checking validates ordering and types
  for functions and methods (a default on a trait signature is not used by
  method calls), and rejects defaults on generic functions and nested
  functions. `self` cannot have a default.
- **Overloading** allows multiple concrete top-level functions, and multiple
  inherent methods on a type, to share a name with different parameter types.
  Calls resolve by arity (including defaults) and argument types; ambiguous
  calls, duplicate signatures, and using an overloaded function as a value are
  errors. Generic functions cannot be overloaded.
- **`for` loops** read `for x in a..b` (range; both bounds `Int`, `b` excluded)
  or `for x in array` (array). `in` is a contextual identifier, not a keyword.
  `break` and `continue` are statements and are type errors outside a loop.
- **`loop`** is `loop { ... }` and repeats until `break` or `return`.
- **`fn` inside a block** declares a local function. The parser lowers it to
  an immutable binding holding a closure; an omitted return type becomes
  `Unit`. Nested functions cannot have default parameter values. A nested
  function is not in scope inside its own body, so direct recursion is
  reported as `undefined function`. The formatter prints a nested function as
  `let name = |...| -> ... { ... }`, which is the lowered form.
- **`match`** matches a scrutininee expression against arms. Each arm is
  `pattern => block`; arms are separated by commas or newlines, trailing
  commas are allowed. The arm body is always a block and has no value. Patterns:
  - `_` (alone, no parentheses) is a wildcard.
  - A name with parentheses, containing `::`, or starting with an ASCII
    uppercase letter is an enum variant pattern: `Name` or `Name(p1, p2)`
    (patterns nested recursively). Cross-module variants must be qualified
    (`alias::Enum::Variant`).
  - Any other identifier is a binding pattern.
- **Closures** are `|x: Int, y: Int| -> Int { ... }`, with an empty parameter
  list written `||` or `| |`. Parameter type annotations are required
  (`IDENT : type`); the return type is optional; trailing commas are accepted.
  The body is a block. There are no expression-bodied closures.
- **Tuples** are `(a, b)` and have type `(T, U)`. A one-element tuple is
  `(a,)`. Tuple elements are accessed with `.0`, `.1`, ... . `let (a, b) = value`
  destructures a tuple. Tuple patterns are allowed in `match`.
- **Generic function values** use explicit type arguments without a call:
  `id::<Int>` produces a value of type `fn(Int) -> Int`. The type argument
  list must be complete.
- **Calls** have the form `qualified_name "(" args ")"` or
  `receiver.method(args)`. Only names and method calls can start a call; a
  parenthesized expression or closure cannot be called directly.
- **Struct literals** `Name { field: value, ... }` are recognized only when
  the name is type-like: it contains `::` or starts with an uppercase letter.
  Fields are separated by commas or newlines (trailing comma allowed). A
  lowercase `name { ... }` is not a struct literal.
- **Postfix chains** `.field`, `.method(args)`, and `[index]` apply to array
  literals, calls, names, struct literals, and parenthesized expressions.
  Closures are parsed directly in primary position and do not receive a
  postfix chain.
- **Arrays** are `[e1, e2, ...]` with optional trailing comma; `[]` parses and
  is typed by the type checker.
- **Type syntax** includes arrays `[T]` (sugar for `Array<T>`), function types
  `fn(T, ...) [-> R]`, and qualified/parameterized names `Name<T, ...>`.
  Whether a name is known, arity, and kind are decided by the type checker.
- **Parentheses** may group any expression; the resulting expression keeps the
  inner kind and gets a span through the closing parenthesis.
- **Assignment** is recognized only in statement position. `a = b` parses as an
  assignment; any expression may be the left side syntactically, and the type
  checker rejects non-assignable targets. Variable, field (`s.f = v`), and
  index (`arr[i] = v`) targets are supported. There is no compound assignment
  (`+=`).
- **Chained comparisons** such as `a < b < c` parse left-associatively and fail
  type checking unless overloaded types make the intermediate result
  comparable.
- **`else if`** is parsed as an `if` nested in the `else` branch and printed
  back as `else if`; an `else` is recognized immediately after the `then`
  block (newlines between `}` and `else` are whitespace).

## Precedence and associativity

From tightest to loosest:

| Level | Operators | Associativity | Meaning |
| --- | --- | --- | --- |
| 1 | `-` `!` (prefix), `.` `.method()`, `[i]`, `?`, grouping | prefix / left | unary negation, logical not, member/index access, early-return unwrap |
| 2 | `*` `/` `%` | left | multiply, divide, remainder |
| 3 | `+` `-` | left | add / string concatenation, subtract |
| 4 | `<` `<=` `>` `>=` | left | ordering |
| 5 | `==` `!=` | left | equality |
| 6 | `&&` | left | short-circuit and |
| 7 | `\|\|` | left | short-circuit or |

Unary operators nest (`--x`, `!!b`, `-!b` parses, then type checking rejects
`!b` under `-` unless its operand is numeric). Assignment and `return` are not
expressions, so precedence never applies to `=`.

## Statements and separation

Statements are separated by a newline or by one or more `;`.

The parser decides whether a statement ended by comparing token lines:

- After `let`, `var`, `if` (including all `else` branches), `while`, `match`,
  an assignment, or an expression statement, the parser calls `finish_stmt`:
  - one or more `;` is accepted as a terminator;
  - `}` or end of file is accepted;
  - otherwise the next token **must be on a strictly later line** than the
    previous token; a token on the same line is an error (`expected newline or
    `;` after statement, found ...`).
- Imports also call `finish_stmt`.
- For `return`, a token on the same line as `return` starts the return value.
  If the next token is `;`, `}`, end of file, or on a later line, the return
  is bare.

Consequences:

```ember
let a = 1
let b = 2; let c = 3     // allowed: `;` separates on one line
return                   // bare return, even if an expression follows on the next line
return 1                 // returns 1
let x = 1 +              // operator at end of line keeps the expression open
    2
let y = (1 +             // unclosed paren keeps it open, too
    2)
```

Common pitfalls:

- A continuation line that starts with an operator is **not** joined to the
  previous line: `let x = 1` followed by `+ 2` on the next line is two
  statements, and the second fails to parse as an expression.
- `return` followed by a newline and then a value returns nothing; the value
  becomes the next statement.
- `else` on a new line is still attached to the preceding `if` as usual.

## Lexer and parser errors

Lexer diagnostics use phase `lex`:

- `unterminated block comment`
- `unterminated string literal`
- `unterminated string literal (newline in string)`
- `invalid escape sequence \... in string literal`
- `invalid number literal: unexpected ... after digits`
- `integer literal ... is out of range for Int (64-bit signed)`
- `invalid float literal ...`
- `unexpected character \`&\` (did you mean \`&&\`?)`
- `unexpected character \`<c>\``

Parser diagnostics use phase `parse`:

- `expected ... , found ...` for missing punctuation, names, types, or
  expressions, including:
  - `expected \`fn\` to start a function, found ...`
  - `expected module name or path after \`import\`, found ...`
  - `expected \`{\` after struct name` / `enum name` / `trait name` /
    `impl header`
  - `expected \`,\` or \`}\` after field` / `variant` / `field value` /
    `match arm`, `found ...`
  - `expected \`;\` after trait method` (full message: `expected newline or
    \`;\` after trait method`)
  - `expected \`fn\` in trait body` / `impl body, found ...`, or for traits
    the `expect` form `expected \`fn\` in trait body, found ...`
  - `expected \`(\` after \`fn\``, `expected \`:\` after parameter name`
  - `expected \`|\` after closure parameters`
  - `expected \`=>\` after pattern`
  - `expected \`]\` after index` / `array elements` / `array element type`
  - `expected \`)\` after function type parameters` / `arguments` /
    `pattern fields` / `variant fields`
  - `expected \`>\` after type arguments` / `generic parameters`
  - `expected \`{\` after match value`, `expected \`}\` after struct fields` /
    `enum variants` / `trait methods` / `impl methods` / `struct literal` /
    `match arms`
  - `unterminated block: expected \`}\``
  - `expected newline or \`;\` after statement, found ...`
- `default parameter values are not supported on nested functions`
- `pattern bindings cannot have fields`

Both phases stop at the first error. Diagnostics print as:

```text
error[parse]: expected `)` after arguments, found end of file
  --> line 3, column 1
```
