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
- A type name starting in lower case or with `_`, as C and JavaScript code generators write them, is accepted as the
  type of a parameter, result or field and in array, map and sum types, not in a literal such as `_zbr_ty_Point{}`
  nested under a field of the same name. V itself requires a capital letter in hand-written code.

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
