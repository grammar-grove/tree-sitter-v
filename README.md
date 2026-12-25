# tree-sitter-v

[![CI](https://github.com/grammar-grove/tree-sitter-v/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-v/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for V, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [nedpals/tree-sitter-v](https://github.com/nedpals/tree-sitter-v) and detached from its fork network. Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Known limitations

- A generic function or type used as a value without a call, `f := compare[int]`, is read as indexing: telling the two
  apart needs type information.
- A type name starting in lower case or with `_`, as C and JavaScript code generators write them, is not accepted as
  an embedded struct or a generic argument. It is read as an ordinary name wherever that is also valid: the literal in
  `x := _zbr_ty_Point{}` as a name and a block, as `if ready {` has to be, and the result of `type Fn = fn () _s` as a
  statement of its own. V itself requires a capital letter in hand-written code.
- A `volatile` modifier on a struct field is not accepted. A field may itself be named `volatile`, and the grammar
  treats line breaks in a struct body as white space, so the two cannot be told apart.
- `lock`, `rlock` or `select` used as a variable name and indexed, `lock[0]`, is read as the start of a `lock` or
  `select` expression, whose list of locked values may start with `[`.
- The experimental function contracts (`requires` and `ensures` clauses) are not parsed; their syntax is not settled.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.

`queries/tags.scm` comes from tree-sitter-language-pack. The grammar was developed in vlang/vls while that project was
MIT licensed; the current vlang/vls repository is unrelated GPL code and nothing is taken from it.
