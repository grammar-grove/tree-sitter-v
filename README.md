# tree-sitter-v

[![CI](https://github.com/grammar-grove/tree-sitter-v/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-v/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for V, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [nedpals/tree-sitter-v](https://github.com/nedpals/tree-sitter-v) and detached from its fork network. Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Known limitations

About 4% of the `.v` files under V's `vlib` still give a parse error, mostly from the following.

- Lists of types as a comptime operand, `$if T in [u8, int]`: they read as arrays, and a type is not an expression.
- A generic function or a generic type used as a value without a call, `f := compare[int]`: it reads as indexing.
- Fixed array literals with the elements after the type, `[4]int[1, 2, 3, 4]`.
- Sum type variants that carry a payload, `Value(T) | Empty`, and `comptime fn`: both are newer than this grammar.
- `++` and `--` inside a larger expression, `return count++`.
- Keywords used as names, such as a C function called `match` or a field called `lock`, apart from the few listed in
  `grammar.js`.
- `.js.v` declarations with dotted names, `fn JS.Promise.resolve()`.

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
