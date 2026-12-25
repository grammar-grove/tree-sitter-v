const PREC = {
  attributes: 8,
  primary: 7,
  unary: 6,
  multiplicative: 5,
  additive: 4,
  comparative: 3,
  and: 2,
  or: 1,
  resolve: 1,
  composite_literal: -1,
};

const multiplicative_operators = ["*", "**", "/", "%", "<<", ">>", ">>>", "&", "&^"];
const additive_operators = ["+", "-", "|", "^"];
const comparative_operators = ["==", "!=", "<", "<=", ">", ">=", "in", "!in"];
const assignment_operators = multiplicative_operators
  .concat(additive_operators)
  .map((operator) => operator + "=")
  .concat("=", "&&=", "||=");
const unary_operators = ["+", "-", "!", "~", "^", "*", "&", "<-"];
const overloadable_operators = ["+", "-", "*", "**", "/", "%", "<", ">", "==", "!=", "<=", ">=", "[]", "[]="].map(
  (operator) => token(operator),
);

const terminator = choice("\n", "\r", "\r\n");

const unicode_digit = /[0-9]/;
const unicode_letter = /[a-zA-Zα-ωΑ-Ωµ]/;
const unicode_letter_lower = /[a-zα-ωµ]/;
const unicode_letter_upper = /[A-ZΑ-Ω]/;

const letter = choice(unicode_letter, "_");

const hex_digit = /[0-9a-fA-F]/;
const octal_digit = /[0-7]/;
const decimal_digit = /[0-9]/;
const binary_digit = /[01]/;

const hex_digits = seq(hex_digit, repeat(seq(optional("_"), hex_digit)));
const octal_digits = seq(octal_digit, repeat(seq(optional("_"), octal_digit)));
const decimal_digits = seq(decimal_digit, repeat(seq(optional("_"), decimal_digit)));
const binary_digits = seq(binary_digit, repeat(seq(optional("_"), binary_digit)));

const hex_literal = seq("0", choice("x", "X"), optional("_"), hex_digits);
const octal_literal = seq("0", optional(choice("o", "O")), optional("_"), octal_digits);
const decimal_literal = choice("0", seq(/[1-9]/, optional(seq(optional("_"), decimal_digits))));
const binary_literal = seq("0", choice("b", "B"), optional("_"), binary_digits);

// `0019` is decimal.
const int_literal = choice(binary_literal, decimal_literal, octal_literal, hex_literal, seq("0", decimal_digits));

const decimal_exponent = seq(choice("e", "E"), optional(choice("+", "-")), decimal_digits);
const decimal_float_literal = choice(
  seq(decimal_digits, ".", decimal_digits, optional(decimal_exponent)),
  seq(decimal_digits, decimal_exponent),
  seq(".", decimal_digits, optional(decimal_exponent)),
);

const hex_exponent = seq(choice("p", "P"), optional(choice("+", "-")), decimal_digits);
const hex_mantissa = choice(
  seq(optional("_"), hex_digits, ".", optional(hex_digits)),
  seq(optional("_"), hex_digits),
  seq(".", hex_digits),
);
const hex_float_literal = seq("0", choice("x", "X"), hex_mantissa, hex_exponent);
const float_literal = choice(decimal_float_literal, hex_float_literal);

const pub_keyword = "pub";
const const_keyword = "const";
const mut_keyword = "mut";
const shared_keyword = "shared";
const static_keyword = "static";
const global_keyword = "__global";
const fn_keyword = "fn";
const assert_keyword = "assert";
const as_keyword = "as";
const go_keyword = "go";
const asm_keyword = "asm";
const return_keyword = "return";
const type_keyword = "type";
const for_keyword = "for";
const in_keyword = "in";
const is_keyword = "is";
const if_keyword = "if";
const else_keyword = "else";
const union_keyword = "union";
const struct_keyword = "struct";
const enum_keyword = "enum";
const interface_keyword = "interface";
const defer_keyword = "defer";
const unsafe_keyword = "unsafe";
const import_keyword = "import";
const match_keyword = "match";
const lock_keyword = "lock";
const rlock_keyword = "rlock";
const select_keyword = "select";
const none_keyword = "none";
const builtin_type_keywords = [
  "any",
  "voidptr",
  "byteptr",
  "charptr",
  "i8",
  "i16",
  "i32",
  "int",
  "i64",
  "byte",
  "u8",
  "u16",
  "u32",
  "uint",
  "i128",
  "u128",
  "u64",
  "f32",
  "f64",
  "char",
  "bool",
  "string",
  "rune",
  "array",
  "map",
  "mapnode",
  "chan",
  "size_t",
  "usize",
  "isize",
  "float_literal",
  "int_literal",
  "IError",
];

const fixed_array_symbol = "!";
const format_flag = token(/[a-zA-Z_]/);
// Built-in types that are also used as names.
const names_too = ["any", "array", "map", "byte", "string", "char"];

module.exports = grammar({
  name: "v",

  extras: ($) => [$.comment, /\s/],

  word: ($) => $.identifier,

  externals: ($) => [
    $._automatic_separator,
    $._unbraced_interpolation_opening,
    $._interpolation_dot,
    $.comment,
    $._attribute_bracket,
    $._continued_and,
    $._continued_or,
    $._generic_open,
    $._error_sentinel,
  ],

  inline: ($) => [
    $._callee,
    $._type,
    $._string_literal,
    $._field_identifier,
    $._module_identifier,
    $._top_level_declaration,
    $._non_empty_array,
    $._label,
  ],

  supertypes: ($) => [
    $._expression,
    $._type,
    $._simple_type,
    $._statement,
    $._top_level_declaration,
    $._simple_statement,
    $._expression_with_blocks,
  ],

  conflicts: ($) => [
    [$.function_declaration, $._generated_type],
    [$.parameter_declaration, $._generated_type],
    [$._expression, $.call_expression, $._generated_type],
    [$.result_type, $._generated_result],
    [$.option_type, $._generated_option],
    [$._generated_type, $.struct_field_declaration],
    [$._expression, $._generated_type],
    [$._generated_type, $.sql_expression],
    [$.qualified_type, $._generated_type],
    [$.fixed_array_type, $.qualified_type],
    [$._simple_statement, $.type_selector_expression],
    [$._expression_with_blocks],
    [$._expression],
    [$._expression, $._conditional_map],
    [$.import_symbols_list],
    [$.element, $.case_list],
    [$.literal_value, $.comptime_match_expression],
    [$._simple_type, $.struct_field_declaration],
    [$.function_type],
    [$.function_type, $.fn_literal],
    [$._expression_with_blocks, $._conditional_map],
    [$._conditional_map, $._keyed_map],
    [$._listed_type, $._simple_statement, $.type_selector_expression],
    [$._simple_type, $._simple_statement],
    [$._mutable_prefix, $.struct_field_declaration],
    [$.map_type, $.builtin_type],
    [$.selector_expression, $.type_selector_expression],
    [$._reserved_identifier, $.sql_expression],
    [$.expression_list],
    [$._expression, $.fixed_array_type, $._binded_type],
    [$._simple_type, $.return_statement],
    [$.comptime_block_expression, $._comptime_call_type],
    [$.parameter_list, $._mixed_parameter_list],
    [$.fixed_array_type, $._attribute_name],
    [$.unary_expression, $._receive],
    [$._mutable_prefix, $.type_parameter_declaration],
    [$._expression, $.identifier_list],
    [$._reserved_identifier, $.builtin_type],
    [$._reserved_identifier, $.module_clause],
    [$.shared_type, $._mutable_prefix],
    [$._mixed_parameter_list, $.type_only_parameter_list],
    [$.qualified_type, $._attribute_path],
    [$.option_propagator, $._attribute_condition],
    [$._expression, $._attribute_condition],
    [$._simple_type, $._attribute_name],
    [$._expression, $.qualified_type, $._attribute_path],
    [$._expression, $._attribute_name],
    [$._expression, $.call_expression, $._binded_type],
    [$._simple_type, $.variant_declaration],
    [$._reserved_identifier, $.type_declaration],
    [$.variadic_type, $._c_variadic],
    [$.option_propagator, $.option_type],
    [$._expression, $.call_expression, $.struct_field_declaration],
    [$._expression, $.struct_field_declaration],
    [$.literal_value, $.struct_field_declaration_list],
    [$.parenthesized_expression, $.argument_list],
    [$.binary_expression, $._definite_range],
    [$.call_expression, $._single_line_expression],
    [$._element_key, $.labeled_statement, $.empty_labeled_statement],
    [$._expression, $.option_expression],
    [$.sum_type_list],
    [$.binary_expression, $.mutable_expression],
    [$.shared_type, $._reserved_identifier],
    [$.binary_expression, $.expression_list],
    [$.shared_type, $._reserved_identifier, $._mutable_prefix],
    [$._reserved_identifier, $._mutable_prefix],
    [$._simple_type, $.function_declaration],
    [$.selector_expression],
    [$.thread_type, $._reserved_identifier],
    [$.call_expression],
    [$._expression, $.call_expression],
    [$.qualified_type, $._expression],
    [$.fixed_array_type, $._expression],
    [$._binded_type, $._expression],
    [$._unnamed_receiver, $.type_only_parameter_list],
    [$._mutable_prefix],
  ],

  rules: {
    source_file: ($) =>
      repeat(seq(choice($._top_level_declaration, $._statement), optional(choice($._automatic_separator, ";")))),

    _top_level_declaration: ($) =>
      choice(
        $.const_declaration,
        $.global_var_declaration,
        $.function_declaration,
        $.type_declaration,
        $.struct_declaration,
        alias($._binded_struct_declaration, $.struct_declaration),
        $.enum_declaration,
        $.interface_declaration,
        $.import_declaration,
        $.module_clause,
      ),

    _expression: ($) =>
      choice(
        $.empty_literal_value,
        $.int_literal,
        $.float_literal,
        $._string_literal,
        $.rune_literal,
        $._reserved_identifier,
        $.binded_identifier,
        $.identifier,
        $._single_line_expression,
        $.type_initializer,
        $.map,
        $.array,
        $.fixed_array,
        $.fixed_array_literal,
        $.unary_expression,
        $.inc_statement,
        $.dec_statement,
        $.binary_expression,
        $.is_expression,
        $.index_expression,
        $.slice_expression,
        $.option_expression,
        $.lambda_expression,
        $.type_cast_expression,
        $.as_type_cast_expression,
        $.call_expression,
        $.special_call_expression,
        $.fn_literal,
        $.spawn_expression,
        $.selector_expression,
        $.parenthesized_expression,
        $._expression_with_blocks,
      ),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    unary_expression: ($) =>
      prec(PREC.unary, seq(field("operator", choice(...unary_operators)), field("operand", choice($._expression)))),

    binary_expression: ($) => {
      const table = [
        [PREC.multiplicative, choice(...multiplicative_operators)],
        [PREC.additive, choice(...additive_operators)],
        [PREC.comparative, choice(...comparative_operators)],
        // The scanner reads an operator that starts a line, which would otherwise end a struct field.
        [PREC.and, choice("&&", alias($._continued_and, "&&"))],
        [PREC.or, choice("||", alias($._continued_or, "||"))],
      ];

      return choice(
        // `x in 0 .. 8`
        prec.left(
          PREC.comparative,
          seq(
            field("left", $._expression),
            field("operator", choice("in", "!in")),
            field("right", alias($._definite_range, $.range)),
          ),
        ),
        prec.left(
          PREC.comparative,
          seq(field("left", $._listed_type), field("operator", choice("in", "!in")), field("right", $._expression)),
        ),
        prec.left(
          PREC.multiplicative,
          seq(field("left", $._expression), field("operator", "<<"), field("right", $.spread_operator)),
        ),
        ...table.map(([precedence, operator]) =>
          prec.left(
            precedence,
            seq(field("left", $._expression), field("operator", operator), field("right", $._expression)),
          ),
        ),
      );
    },

    as_type_cast_expression: ($) =>
      seq($._expression, as_keyword, choice($._simple_type, $.option_type, $._generated_type)),

    type_cast_expression: ($) =>
      prec.right(
        seq(
          field("type", choice($._simple_type, $.option_type)),
          "(",
          field("operand", $._expression),
          optional(","),
          ")",
          optional($.option_propagator),
        ),
      ),

    call_expression: ($) =>
      choice(
        prec.right(
          PREC.comparative,
          seq(
            field("function", $._callee),
            field("type_parameters", optional(alias($._angle_type_parameters, $.type_parameters))),
            field("arguments", $.argument_list),
            optional($.option_propagator),
          ),
        ),
        // `name[Type](...)` looks like indexing until the `(`, so it carries no static precedence.
        prec.dynamic(
          1,
          seq(
            field("function", $._callee),
            field("type_parameters", alias($._square_type_parameters, $.type_parameters)),
            field("arguments", $.argument_list),
            optional($.option_propagator),
          ),
        ),
      ),

    _callee: ($) =>
      choice(
        $.identifier,
        $.binded_identifier,
        $.comptime_identifier,
        $.selector_expression,
        $.comptime_selector_expression,
        // `Type.new()`.
        $.type_selector_expression,
        // `handlers[0]()`, `make()()` and `(cast)()`.
        $.index_expression,
        $.call_expression,
        $.parenthesized_expression,
        $.c_string_literal,
        $._reserved_identifier,
        // Functions named after a keyword.
        alias(choice("select", "match", "lock"), $.identifier),
        alias($._comptime_type, $.comptime_identifier),
      ),

    // The scanner reads this `<` only where a `>` closes a list of types, so that `i<n` compares.
    _angle_type_parameters: ($) => seq(alias($._generic_open, "<"), comma_sep1($._simple_type), token.immediate(">")),

    _square_type_parameters: ($) =>
      choice(
        seq("[", comma_sep1(choice($._simple_type, $.option_type, $.lifetime)), "]"),
        // `['a]` is one token, so that it is not read as the start of a rune or string.
        alias(token(prec(2, /\['[a-z_]\w*\]/)), $.lifetime),
      ),

    lifetime: ($) => token(/\^'[a-z_]\w*/),

    special_argument_list: ($) =>
      seq("(", choice($._simple_type, $.option_type), optional(seq(",", $._expression)), ")"),

    special_call_expression: ($) =>
      prec.right(
        PREC.comparative,
        seq(
          field("function", choice($.identifier, $.binded_identifier, $.selector_expression, $.comptime_identifier)),
          field("arguments", $.special_argument_list),
          optional($.option_propagator),
        ),
      ),

    comptime_identifier: ($) => comp_time($.identifier),

    _comptime_type: ($) => comp_time(choice($.builtin_type, struct_keyword, enum_keyword, interface_keyword)),

    comptime_selector_expression: ($) => comp_time(seq("(", choice($.selector_expression, $.identifier), ")")),

    // `value?`, `value!` and `value or { ... }` on an operand that is no call, field or element.
    option_expression: ($) =>
      prec.dynamic(
        -1,
        seq(
          field("operand", choice($.identifier, $._reserved_identifier, $.parenthesized_expression)),
          $.option_propagator,
        ),
      ),

    // `|a, b| a + b`
    lambda_expression: ($) =>
      prec.right(
        -2,
        seq(
          choice("||", seq("|", comma_sep(choice($.identifier, $.mutable_identifier, $._reserved_identifier)), "|")),
          field("body", choice($._expression, $.block)),
        ),
      ),

    option_propagator: ($) => prec.right(choice(token("?"), token.immediate("!"), $.or_block)),

    or_block: ($) => seq("or", $.block),

    _expression_with_blocks: ($) =>
      choice(
        $.if_expression,
        $.match_expression,
        $.select_expression,
        $.sql_expression,
        $.lock_expression,
        $.unsafe_expression,
        $.comptime_if_expression,
        $.comptime_match_expression,
        $.comptime_block_expression,
      ),

    comptime_block_expression: ($) => seq("$comptime", choice($.block, $.parenthesized_expression)),

    _single_line_expression: ($) =>
      choice($.pseudo_comptime_identifier, $.type_selector_expression, $.none, $.true, $.false),

    escape_sequence: ($) =>
      token.immediate(
        prec(
          1,
          seq(
            "\\",
            choice(/u[a-fA-F\d]{4}/, /U[a-fA-F\d]{8}/, /x[a-fA-F\d]{2}/, /\d{3}/, /\r?\n/, /['"abfrntv\$\\]/, /\S/),
          ),
        ),
      ),

    none: ($) => none_keyword,
    true: ($) => "true",
    false: ($) => "false",

    spread_operator: ($) => prec.right(PREC.unary, seq("...", $._expression)),

    type_initializer: ($) =>
      prec(
        PREC.composite_literal,
        choice(
          // `_zbr_ty_Point{}`: taken only where the name cannot stand alone before a block.
          seq(field("type", $._generated_type), field("body", $.literal_value)),
          // An anonymous struct value: `struct { name: 'x' }`.
          seq(choice(struct_keyword, union_keyword), field("body", $.literal_value)),
          seq(
            field(
              "type",
              choice(
                $.builtin_type,
                $.type_identifier,
                $.type_placeholder,
                $.generic_type,
                $._binded_type,
                $.qualified_type,
                $.pointer_type,
                $.array_type,
                $.fixed_array_type,
                $.map_type,
                $.channel_type,
                $.option_type,
                $.anonymous_struct_type,
              ),
            ),
            field("body", $.literal_value),
          ),
        ),
      ),

    literal_value: ($) =>
      seq(
        "{",
        optional(
          choice(
            repeat(seq(choice($.spread_operator, $.keyed_element), optional(choice(",", $._automatic_separator)))),
            // For short struct init syntax
            seq(
              $.element,
              repeat(seq(choice(",", $._automatic_separator), $.element)),
              optional(choice(",", $._automatic_separator)),
            ),
          ),
        ),
        "}",
      ),

    element: ($) => $._expression,

    keyed_element: ($) => seq(field("name", $._element_key), ":", field("value", $._expression)),

    _element_key: ($) =>
      choice(
        prec(1, $._field_identifier),
        $._reserved_identifier,
        alias(
          choice(
            "match",
            "spawn",
            "lock",
            "rlock",
            "select",
            "return",
            "if",
            "for",
            "atomic",
            "struct",
            "union",
            "is",
            "in",
            "enum",
            "fn",
            "none",
            "mut",
            "pub",
            "volatile",
          ),
          $.field_identifier,
        ),
        $.true,
        $.false,
        $.builtin_type,
        $.unsafe_expression,
        alias("unsafe", $.field_identifier),
        $.rune_literal,
        $.float_literal,
        $.unary_expression,
        $.binary_expression,
        $.type_cast_expression,
        $.type_identifier,
        $._string_literal,
        $.int_literal,
        $.call_expression,
        $.selector_expression,
        $.type_selector_expression,
        $.index_expression,
        $.array,
        $.fixed_array,
        $.if_expression,
      ),

    map: ($) => choice($._keyed_map, prec.dynamic(-10, $._conditional_map)),

    // `{...base}`, and the dynamic `sql` blocks: `{ if name != '' { name == name } }`
    _conditional_map: ($) =>
      prec(
        PREC.composite_literal,
        seq(
          "{",
          repeat1(
            seq(
              choice($.spread_operator, $.if_expression, $.binary_expression),
              optional(choice(",", $._automatic_separator)),
            ),
          ),
          "}",
        ),
      ),

    _keyed_map: ($) =>
      prec(
        PREC.composite_literal,
        seq(
          "{",
          repeat(seq($.spread_operator, optional(choice(",", $._automatic_separator)))),
          $.keyed_element,
          optional(choice(",", $._automatic_separator)),
          repeat(seq(choice($.keyed_element, $.spread_operator), optional(choice(",", $._automatic_separator)))),
          "}",
        ),
      ),

    // `[1, 2] @[freed]`
    array: ($) =>
      prec.right(
        PREC.composite_literal,
        seq($._non_empty_array, optional(alias($._at_attribute, $.attribute_declaration))),
      ),

    fixed_array: ($) => prec.right(PREC.composite_literal, seq($._non_empty_array, fixed_array_symbol)),

    _non_empty_array: ($) =>
      seq(
        "[",
        repeat(
          seq(choice($._expression, $.spread_operator, $._listed_type), optional(choice(",", $._automatic_separator))),
        ),
        "]",
      ),

    _listed_type: ($) =>
      prec(
        -2,
        choice(
          $.builtin_type,
          $.type_identifier,
          $.type_placeholder,
          $.array_type,
          $.channel_type,
          $.map_type,
          $.option_type,
          $.generic_type,
          alias($._comptime_type, $.comptime_identifier),
          $.comptime_identifier,
        ),
      ),

    // `[3]int[1, 2, 3]`
    fixed_array_literal: ($) =>
      prec(
        PREC.primary,
        seq(
          field("type", $.fixed_array_type),
          token.immediate("["),
          repeat(seq(choice($._expression, $.spread_operator), optional(","))),
          "]",
        ),
      ),

    fixed_array_type: ($) =>
      seq(
        "[",
        field(
          "size",
          choice(
            "..",
            $.binded_identifier,
            $.special_call_expression,
            $.int_literal,
            $.identifier,
            $.selector_expression,
            $.binary_expression,
            $.call_expression,
            $.type_cast_expression,
          ),
        ),
        "]",
        field("element", choice($._simple_type, $.option_type, $._generated_type)),
      ),

    array_type: ($) =>
      prec(
        PREC.resolve,
        seq(
          "[",
          "]",
          field(
            "element",
            // `[](?Item)`
            choice($._simple_type, $.option_type, $.typeof_type, $._generated_type, seq("(", $.option_type, ")")),
          ),
        ),
      ),

    // A bare `...` ends the parameters of a C function.
    variadic_type: ($) => prec.right(seq("...", optional(choice($._simple_type, $.option_type)))),

    pointer_type: ($) =>
      prec(
        PREC.unary,
        seq(
          "&",
          optional(alias(token.immediate(/'[a-z_]\w*/), $.lifetime)),
          choice($._simple_type, $.option_type, $._generated_type),
        ),
      ),

    map_type: ($) =>
      seq(
        "map",
        "[",
        field("key", choice($._simple_type, $._generated_type)),
        "]",
        field("value", choice($._type, $._generated_type)),
      ),

    channel_type: ($) =>
      prec.right(
        PREC.primary,
        seq("chan", optional(mut_keyword), field("value", choice($._simple_type, $._generated_type))),
      ),

    shared_type: ($) => seq(choice(shared_keyword, "atomic"), $._simple_type),

    thread_type: ($) =>
      prec.right(seq("thread", optional(choice($._simple_type, $.option_type, $.result_type, $.multi_return_type)))),

    int_literal: ($) => token(int_literal),

    float_literal: ($) => token(float_literal),

    rune_literal: ($) =>
      token(
        seq(
          "`",
          choice(
            /[^'\\]/,
            "'",
            '"',
            seq(
              "\\",
              choice(
                "0",
                "`",
                seq("x", hex_digit, hex_digit),
                seq(octal_digit, octal_digit, octal_digit),
                seq("u", hex_digit, hex_digit, hex_digit, hex_digit),
                seq("U", hex_digit, hex_digit, hex_digit, hex_digit, hex_digit, hex_digit, hex_digit, hex_digit),
                seq(choice("a", "b", "e", "f", "n", "r", "t", "v", "\\", "'", '"')),
              ),
            ),
          ),
          "`",
        ),
      ),

    _string_literal: ($) => choice($.c_string_literal, $.raw_string_literal, $.interpreted_string_literal),

    c_string_literal: ($) => choice(interpolated_string($, "c'", "'"), interpolated_string($, 'c"', '"')),

    // One token: `//` in it starts no comment.
    raw_string_literal: ($) => token(choice(seq("r'", /[^']*/, "'"), seq('r"', /[^"]*/, '"'))),

    interpreted_string_literal: ($) =>
      choice(
        interpolated_string($, "'", "'"),
        interpolated_string($, '"', '"'),
        interpolated_string($, "js'", "'"),
        interpolated_string($, 'js"', '"'),
      ),

    string_interpolation: ($) =>
      choice(
        seq(token.immediate("${"), choice($._expression, $._listed_type), optional($.format_specifier), "}"),
        // `$name` and `$name.field`; anything else after the name is string content.
        seq(
          alias($._unbraced_interpolation_opening, "$"),
          choice(
            alias($._interpolated_identifier, $.identifier),
            alias($._interpolated_selector, $.selector_expression),
          ),
        ),
      ),

    _interpolated_identifier: ($) => token.immediate(/[\p{L}_][\p{L}\p{N}_]*/),

    _interpolated_selector: ($) =>
      prec.left(
        seq(
          field(
            "operand",
            choice(
              alias($._interpolated_identifier, $.identifier),
              alias($._interpolated_selector, $.selector_expression),
            ),
          ),
          alias($._interpolation_dot, "."),
          field("field", alias($._interpolated_identifier, $.identifier)),
        ),
      ),

    format_specifier: ($) =>
      seq(
        token(":"),
        choice(
          format_flag,
          token(/[-+0#]+/),
          seq(token(/[-+0#]+/), format_flag),
          // A width computed at run time: `${name:(width)}`.
          seq(
            optional(token(/[-+0#]+/)),
            optional($._format_number),
            $.parenthesized_expression,
            optional(seq(".", $.parenthesized_expression)),
            optional(format_flag),
          ),
          seq(
            optional(token(/[-+0#]+/)),
            choice(seq($._format_number, optional(seq(".", $._format_number))), seq(".", $._format_number)),
            optional(format_flag),
          ),
        ),
      ),

    // Widths such as `08` are not integer literals.
    _format_number: ($) => alias(token(/[0-9]+/), $.int_literal),

    _reserved_identifier: ($) =>
      alias(
        choice("array", "string", "char", "sql", "byte", "thread", "shared", "module", "any", "type"),
        $.identifier,
      ),

    identifier: ($) =>
      token(
        choice(
          seq(choice(unicode_letter_lower, "_"), repeat(choice(letter, unicode_digit))),
          // `@type` names a symbol after a keyword.
          seq("@", token.immediate(/[a-z_][a-zA-Z0-9_]*/)),
        ),
      ),

    // Some of the syntaxes in V are restricted
    // to be in a single line. That's why an identifier
    // immediate token is created to solve this concern.
    immediate_identifier: ($) =>
      token.immediate(seq(choice(unicode_letter_lower, "_"), repeat(choice(letter, unicode_digit, "_")))),

    _old_identifier: ($) => token(seq(letter, repeat(choice(letter, unicode_digit)))),

    _mutable_prefix: ($) =>
      choice(seq(mut_keyword, optional(choice(static_keyword, "volatile"))), shared_keyword, "atomic", "volatile"),

    mutable_identifier: ($) => prec(PREC.resolve, seq($._mutable_prefix, choice($.identifier, $._reserved_identifier))),

    _mutable_expression_2: ($) =>
      prec(PREC.resolve, seq($._mutable_prefix, choice($.selector_expression, $.index_expression))),

    mutable_expression: ($) => prec(PREC.resolve, seq($._mutable_prefix, $._expression)),

    binded_identifier: ($) =>
      seq(
        field("language", choice("C", "JS")),
        token.immediate("."),
        field("name", choice($.identifier, alias($._old_identifier, $.identifier))),
      ),

    identifier_list: ($) =>
      comma_sep1(choice($.mutable_identifier, $.identifier, $._reserved_identifier, $.type_placeholder)),

    expression_list: ($) => prec(PREC.resolve, comma_sep1(choice($._expression, $.mutable_expression))),

    // TODO: any expression on the right that is recognized
    // as external tokens will be deduced as separate nodes
    // instead of having under the same expression_list node
    _expression_list_repeat1: ($) =>
      seq(choice($._expression, $.mutable_expression), repeat1(seq(",", choice($._expression, $.mutable_expression)))),

    parameter_declaration: ($) =>
      seq(
        field("name", choice($.mutable_identifier, $.identifier, $._reserved_identifier)),
        // `a, b int`
        repeat(seq(",", field("name", choice($.identifier, $._reserved_identifier)))),
        field(
          "type",
          choice(
            $._simple_type,
            $.option_type,
            $.result_type,
            $.variadic_type,
            $.typeof_type,
            $._generated_type,
            // A packed array of narrow integers: `[8]u7{packed: true}`.
            alias($._packed_array_type, $.type_initializer),
          ),
        ),
      ),

    _packed_array_type: ($) => seq(field("type", $.fixed_array_type), field("body", $.literal_value)),

    parameter_list: ($) =>
      prec(
        PREC.resolve,
        seq(
          "(",
          // A line break separates parameters as a comma does.
          optional(
            seq(
              choice($.parameter_declaration, alias($._c_variadic, $.variadic_type)),
              repeat(
                seq(
                  choice(",", $._automatic_separator),
                  choice($.parameter_declaration, alias($._c_variadic, $.variadic_type)),
                ),
              ),
              optional(choice(",", $._automatic_separator)),
            ),
          ),
          ")",
        ),
      ),

    _c_variadic: ($) => "...",

    // C declarations may leave the first parameters unnamed.
    _mixed_parameter_list: ($) =>
      seq(
        "(",
        choice(
          seq(repeat1(seq($.type_parameter_declaration, ",")), $.parameter_declaration),
          seq(repeat1(seq($.parameter_declaration, ",")), $.type_parameter_declaration),
        ),
        repeat(seq(",", choice($.parameter_declaration, $.type_parameter_declaration))),
        ")",
      ),

    empty_literal_value: ($) => prec(PREC.composite_literal, seq("{", "}")),

    argument_list: ($) =>
      seq(
        "(",
        optional(
          seq(
            choice($._expression, $.mutable_expression, $.keyed_element, $.spread_operator, $._listed_type),
            // TODO: accept terminator as argument separator for now
            // to avoid complexities in the grammar.
            // Finalize the syntax with keyed elements (aka struct init fields)
            repeat(
              seq(
                choice(",", $._automatic_separator),
                choice($._expression, $.mutable_expression, $.keyed_element, $.spread_operator, $._listed_type),
              ),
            ),
            optional(choice(",", $._automatic_separator)),
          ),
        ),
        ")",
      ),

    _type: ($) => choice($._simple_type, $.option_type, $.result_type, $.multi_return_type, $.typeof_type),

    option_type: ($) => prec.right(seq("?", optional(choice($._simple_type, $.multi_return_type, $._generated_type)))),

    result_type: ($) =>
      prec.right(
        seq("!", optional(choice($._simple_type, $.multi_return_type, $.typeof_type, $._void_type, $._generated_type))),
      ),

    _void_type: ($) => alias("void", $.builtin_type),

    typeof_type: ($) => prec.right(seq("typeof", "(", $._expression, ")", optional(seq(".", $.identifier)))),

    multi_return_type: ($) => seq("(", comma_sep1(choice($._simple_type, $.option_type, $.result_type)), ")"),

    type_list: ($) => comma_sep1($._simple_type),

    _simple_type: ($) =>
      choice(
        $.builtin_type,
        // Integers of arbitrary width: `u256`.
        alias(token(/[iu][0-9]{3}/), $.builtin_type),
        $.type_identifier,
        $.type_placeholder,
        alias("C", $.type_placeholder),
        $._binded_type,
        $.qualified_type,
        $.pointer_type,
        $.array_type,
        $.fixed_array_type,
        $.function_type,
        $.generic_type,
        $.map_type,
        $.channel_type,
        $.shared_type,
        $.thread_type,
        $.anonymous_struct_type,
        alias($._comptime_call_type, $.comptime_block_expression),
      ),

    _comptime_call_type: ($) => seq(choice("$comptime", "$word"), $.parenthesized_expression),

    anonymous_struct_type: ($) => seq(choice(struct_keyword, union_keyword), $.struct_field_declaration_list),

    type_parameters: ($) =>
      choice(prec(PREC.resolve, $._angle_type_parameters), $._square_type_parameters, $._constrained_type_parameters),

    _constrained_type_parameters: ($) =>
      seq("[", comma_sep1(seq($._simple_type, field("constraint", $._simple_type))), "]"),

    builtin_type: ($) =>
      choice(
        prec.right(PREC.resolve, choice(...builtin_type_keywords.filter((name) => !names_too.includes(name)))),
        ...names_too,
      ),

    _binded_type: ($) => prec.right(alias($.binded_identifier, $.binded_type)),

    generic_type: ($) => prec(PREC.resolve, seq(choice($.qualified_type, $.type_identifier), $.type_parameters)),

    qualified_type: ($) =>
      seq(
        field("module", $._module_identifier),
        ".",
        field("name", choice($.type_identifier, alias($.type_placeholder, $.type_identifier))),
      ),

    type_placeholder: ($) => token(unicode_letter_upper),

    pseudo_comptime_identifier: ($) => seq("@", alias(/[A-Z][A-Z0-9_]+/, $.identifier)),

    type_identifier: ($) => token(seq(unicode_letter_upper, repeat1(choice(letter, unicode_digit)))),

    _module_identifier: ($) => alias($.identifier, $.module_identifier),

    _field_identifier: ($) => alias($.identifier, $.field_identifier),

    _statement_list: ($) =>
      repeat1(
        seq(
          // Declarations appear in blocks under a top-level `$if`.
          choice($._statement, $._top_level_declaration),
          optional(choice($._automatic_separator, ";")),
        ),
      ),

    _statement: ($) =>
      choice(
        $._simple_statement,
        $.assert_statement,
        $.continue_statement,
        $.break_statement,
        $.return_statement,
        $.asm_statement,
        $.go_statement,
        $.goto_statement,
        $.labeled_statement,
        $.defer_statement,
        $.for_statement,
        $.comptime_for_statement,
        $.send_statement,
        $.block,
        $.hash_statement,
        // `$dbg` stops in the debugger.
        alias($._debugger_statement, $.comptime_identifier),
      ),

    _debugger_statement: ($) => seq("$", alias("dbg", $.identifier)),

    _simple_statement: ($) =>
      choice(
        $._expression,
        $.assignment_statement,
        $.short_var_declaration,
        // The value of a branch of a compile-time function that returns a type.
        prec.dynamic(-10, $.type_placeholder),
      ),

    inc_statement: ($) => prec(PREC.primary, seq($._expression, "++")),

    dec_statement: ($) => prec(PREC.primary, seq($._expression, "--")),

    send_statement: ($) => prec(PREC.unary, seq(field("channel", $._expression), "<-", field("value", $._expression))),

    short_var_declaration: ($) =>
      prec.right(seq(field("left", $.expression_list), ":=", field("right", $.expression_list))),

    assignment_statement: ($) =>
      seq(
        field("left", $.expression_list),
        field("operator", choice(...assignment_operators)),
        field("right", $.expression_list),
      ),

    assert_statement: ($) => prec.right(seq(assert_keyword, $._expression, optional(seq(",", $._expression)))),

    block: ($) =>
      seq(
        "{",
        optional(
          choice(
            $._statement_list,
            alias($._expression_list_repeat1, $.expression_list),
            alias($.empty_labeled_statement, $.labeled_statement),
            seq(
              $._statement_list,
              choice(
                alias($._expression_list_repeat1, $.expression_list),
                alias($.empty_labeled_statement, $.labeled_statement),
              ),
            ),
          ),
        ),
        "}",
      ),

    defer_statement: ($) => seq(defer_keyword, optional(seq("(", fn_keyword, ")")), $.block),

    unsafe_expression: ($) => prec.right(seq(unsafe_keyword, $.block, optional($.option_propagator))),

    overloadable_operator: ($) => choice(...overloadable_operators),

    exposed_variables_list: ($) => seq("[", $.expression_list, "]"),

    function_declaration: ($) =>
      prec.right(
        seq(
          field("attributes", optional($.attribute_list)),
          optional(pub_keyword),
          optional("comptime"),
          fn_keyword,
          // `fn (Receiver) name()` leaves the receiver unnamed.
          field("receiver", optional(choice($.parameter_list, alias($._unnamed_receiver, $.type_only_parameter_list)))),
          field("exposed_variables", optional($.exposed_variables_list)),
          field(
            "name",
            choice(
              $.binded_identifier,
              alias($._binded_member_name, $.binded_identifier),
              $.identifier,
              $.overloadable_operator,
              $.static_method_name,
              alias($.builtin_type, $.identifier),
            ),
          ),
          field("type_parameters", optional($.type_parameters)),
          field(
            "parameters",
            choice($.parameter_list, $.type_only_parameter_list, alias($._mixed_parameter_list, $.parameter_list)),
          ),
          field(
            "result",
            optional(
              choice(
                $._type,
                // A compile-time function that returns a type.
                alias("type", $.builtin_type),
                $._generated_type,
                alias($._generated_option, $.option_type),
                alias($._generated_result, $.result_type),
              ),
            ),
          ),
          field("body", optional($.block)),
        ),
      ),

    _unnamed_receiver: ($) => seq("(", $.type_parameter_declaration, ")"),

    // `fn JS.Math.pow()`
    _binded_member_name: ($) =>
      seq(
        field("language", "JS"),
        token.immediate("."),
        field("name", choice($.identifier, alias($._old_identifier, $.identifier))),
        repeat1(seq(token.immediate("."), field("name", choice($.identifier, alias($._old_identifier, $.identifier))))),
      ),

    _generated_option: ($) => seq("?", $._generated_type),

    _generated_result: ($) => seq("!", $._generated_type),

    // `fn Type.method()`.
    static_method_name: ($) =>
      seq(
        field(
          "type",
          choice(
            $.type_identifier,
            alias($.type_placeholder, $.type_identifier),
            alias($.identifier, $.type_identifier),
          ),
        ),
        ".",
        field("name", choice($.identifier, $._reserved_identifier)),
      ),

    function_type: ($) =>
      seq(
        fn_keyword,
        field("parameters", choice($.parameter_list, $.type_only_parameter_list)),
        field("result", optional(choice($._type, $._generated_type))),
      ),

    type_only_parameter_list: ($) =>
      seq("(", optional(seq(comma_sep1($.type_parameter_declaration), optional(","))), ")"),

    type_parameter_declaration: ($) =>
      seq(
        optional(mut_keyword),
        field("type", choice($._simple_type, $.option_type, $.variadic_type, $._generated_type)),
      ),

    fn_literal: ($) =>
      prec.right(
        seq(
          fn_keyword,
          optional(
            choice(
              seq(
                field("exposed_variables", $.exposed_variables_list),
                field("type_parameters", optional(alias($._square_type_parameters, $.type_parameters))),
              ),
              field("type_parameters", alias($._square_type_parameters, $.type_parameters)),
            ),
          ),
          field("parameters", $.parameter_list),
          field("result", optional($._type)),
          field("body", $.block),
          field("arguments", optional($.argument_list)),
          optional($.option_propagator),
        ),
      ),

    global_var_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        global_keyword,
        choice(
          $._global_declaration,
          seq(
            "(",
            repeat(seq($._global_declaration, terminator)),
            // `__global (calls int)`
            optional($._global_declaration),
            ")",
          ),
        ),
      ),

    _global_declaration: ($) =>
      seq(optional(choice("const", "volatile")), choice($._global_var_spec, $.global_var_type_initializer)),

    _global_var_spec: ($) => alias($.const_spec, $.global_var_spec),

    global_var_type_initializer: ($) =>
      seq(
        field("name", $.identifier),
        field("type", choice($._type, $._generated_type)),
        optional(seq("=", field("value", $._expression))),
      ),

    const_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        const_keyword,
        choice($.const_spec, seq("(", repeat1(seq($.const_spec, terminator)), ")")),
      ),

    const_spec: ($) =>
      choice(
        seq(
          field("name", choice($.identifier, alias($._old_identifier, $.identifier))),
          "=",
          field("value", $._expression),
        ),
        seq(
          field("name", $.binded_identifier),
          choice(field("type", $._simple_type), seq("=", field("value", $._expression))),
        ),
      ),

    asm_statement: ($) => seq(asm_keyword, repeat1($.identifier), $._content_block),

    // NOTE: this should be put into a separate grammar
    // to avoid any "noise" (i guess)
    sql_expression: ($) =>
      prec.right(
        seq(
          "sql",
          optional(choice($.identifier, $.selector_expression)),
          $._content_block,
          optional($.option_propagator),
        ),
      ),

    // Loose checking for asm and sql statements
    _content_block: ($) => seq("{", repeat1($._content), "}"),

    _content: ($) => choice(token.immediate(prec(1, /[^{}]+/)), seq(token.immediate("{"), repeat($._content), "}")),

    break_statement: ($) => prec.right(seq("break", optional(alias($._label, $.label_name)))),

    continue_statement: ($) => prec.right(seq("continue", optional(alias($._label, $.label_name)))),

    return_statement: ($) =>
      prec.right(seq(return_keyword, optional(choice($.expression_list, $._listed_type, $.anonymous_struct_type)))),

    type_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        type_keyword,
        field(
          "name",
          choice(
            $.type_identifier,
            alias($.type_placeholder, $.type_identifier),
            $.builtin_type,
            $._binded_type,
            // C names such as `uintptr_t`.
            alias($.identifier, $.type_identifier),
          ),
        ),
        field("type_parameters", optional($.type_parameters)),
        "=",
        field("types", alias($.sum_type_list, $.type_list)),
      ),

    sum_type_list: ($) =>
      seq(
        choice($._simple_type, $.option_type, $.variant_declaration, $._generated_type),
        repeat(seq("|", choice($._simple_type, $.option_type, $.variant_declaration, $._generated_type))),
      ),

    // Lower-case type names of the JS and generated code, such as `_zbr_ty_Point`.
    _generated_type: ($) => prec.dynamic(-10, alias($.identifier, $.type_identifier)),

    variant_declaration: ($) =>
      seq(
        field("name", choice($.type_identifier, alias($.type_placeholder, $.type_identifier))),
        "(",
        field("type", choice($._simple_type, $.option_type)),
        ")",
      ),

    go_statement: ($) => seq(go_keyword, $._expression),

    spawn_expression: ($) => prec.right(PREC.unary, seq("spawn", $._expression)),

    goto_statement: ($) => seq("goto", alias($._label, $.label_name)),

    _label: ($) => choice($.identifier, $.type_identifier, $.type_placeholder),

    labeled_statement: ($) => seq(field("label", alias($._label, $.label_name)), ":", $._statement),

    empty_labeled_statement: ($) => prec.left(seq(field("label", alias($._label, $.label_name)), ":")),

    for_statement: ($) =>
      seq(
        for_keyword,
        optional(
          choice(
            $.for_in_operator,
            $.cstyle_for_clause,
            $._expression, // condition-based for
          ),
        ),
        field("body", $.block),
      ),

    comptime_for_statement: ($) => seq("$for", $.for_in_operator, field("body", $.block)),

    for_in_operator: ($) =>
      prec.left(
        PREC.primary,
        seq(
          field("left", choice($._expression, $.identifier_list)),
          in_keyword,
          field("right", choice(alias($._definite_range, $.range), $._expression, alias("map", $.identifier))),
        ),
      ),

    _definite_range: ($) =>
      prec(PREC.multiplicative, seq(field("start", $._expression), choice("..", "..."), field("end", $._expression))),

    _range: ($) =>
      prec(
        PREC.multiplicative,
        seq(field("start", optional($._expression)), "..", field("end", optional($._expression))),
      ),

    selector_expression: ($) =>
      prec(
        PREC.primary,
        seq(
          field(
            "operand",
            choice(
              $._expression,
              $.comptime_identifier,
              prec.dynamic(-1, $.type_identifier),
              prec.dynamic(-1, $.generic_type),
              prec.dynamic(-1, $.builtin_type),
            ),
          ),
          ".",
          field(
            "field",
            choice(
              $.identifier,
              $.type_identifier,
              alias($.type_placeholder, $.type_identifier),
              $._reserved_identifier,
              $.comptime_identifier,
              $.comptime_selector_expression,
            ),
          ),
          optional($.option_propagator),
        ),
      ),

    index_expression: ($) =>
      prec.right(
        PREC.primary,
        seq(
          field("operand", $._expression),
          choice("[", token.immediate("#[")),
          field("index", choice($._expression, $._listed_type)),
          repeat(seq(",", field("index", choice($._expression, $._listed_type, alias($._range, $.range))))),
          "]",
          optional($.option_propagator),
        ),
      ),

    slice_expression: ($) =>
      prec.right(
        PREC.primary,
        seq(
          field("operand", $._expression),
          choice("[", token.immediate("#[")),
          $._range,
          repeat(seq(",", choice($._range, $._expression))),
          "]",
          optional($.option_propagator),
        ),
      ),

    cstyle_for_clause: ($) =>
      prec.left(
        seq(
          field("initializer", optional($._simple_statement)),
          ";",
          field("condition", optional($._expression)),
          ";",
          field("update", optional(choice($._simple_statement, alias($._expression_list_repeat1, $.expression_list)))),
        ),
      ),

    comptime_if_expression: ($) =>
      seq(
        "$" + if_keyword,
        // `?` after an operand tests whether a `-d` flag was given: `a && b ?`.
        field("condition", seq($._expression, repeat(seq("?", optional(seq(choice("&&", "||"), $._expression)))))),
        field("consequence", $.block),
        optional(seq("$else", field("alternative", choice($.block, $.comptime_if_expression)))),
      ),

    comptime_match_expression: ($) =>
      seq(
        "$" + match_keyword,
        field(
          "condition",
          choice(
            $._expression,
            $.type_placeholder,
            $.comptime_identifier,
            alias($._comptime_type, $.comptime_identifier),
          ),
        ),
        "{",
        repeat($.expression_case),
        optional(alias($._comptime_default_case, $.default_case)),
        "}",
      ),

    _comptime_default_case: ($) => seq("$else", field("consequence", $.block)),

    if_expression: ($) =>
      seq(
        if_keyword,
        choice(field("condition", $._expression), field("initializer", $.short_var_declaration)),
        field("consequence", $.block),
        optional(seq(else_keyword, field("alternative", choice($.block, $.if_expression)))),
      ),

    is_expression: ($) =>
      prec.left(
        PREC.comparative,
        seq(
          field(
            "left",
            choice(
              $.type_placeholder,
              $.builtin_type,
              $.mutable_identifier,
              alias($._mutable_expression_2, $.mutable_expression),
              $.mutable_expression,
              $._expression,
            ),
          ),
          choice(is_keyword, "!" + is_keyword),
          field(
            "right",
            choice($.option_type, $.result_type, $._simple_type, $.none, $.comptime_identifier, $.identifier),
          ),
        ),
      ),

    attribute_spec: ($) =>
      prec(
        PREC.attributes,
        choice(
          seq(if_keyword, $._attribute_condition, repeat(seq(choice("&&", "||"), $._attribute_condition))),
          $._attribute_name,
          $._string_literal,
          seq(
            field("name", $._attribute_name),
            ":",
            field(
              "value",
              choice(
                $._string_literal,
                $.identifier,
                $.type_identifier,
                alias($.type_placeholder, $.type_identifier),
                $.int_literal,
                $.float_literal,
                $.true,
                $.false,
              ),
            ),
          ),
          seq($._attribute_name, $.argument_list),
        ),
      ),

    _attribute_condition: ($) => seq(optional("!"), $.identifier, optional("?")),

    _attribute_name: ($) =>
      choice(
        $.identifier,
        $.type_identifier,
        alias($.type_placeholder, $.type_identifier),
        alias("unsafe", $.identifier),
        // `@[attrs.Route('/')]`
        alias($._attribute_path, $.selector_expression),
      ),

    _attribute_path: ($) =>
      seq(field("operand", $.identifier), ".", field("field", choice($.identifier, $.type_identifier))),

    attribute_declaration: ($) =>
      seq(choice("@[", "["), seq($.attribute_spec, repeat(seq(";", $.attribute_spec))), "]"),

    // Ahead of a declaration a bare `[` must be told from an array literal, which the scanner does.
    attribute_list: ($) =>
      repeat1(
        seq(
          alias($._leading_attribute, $.attribute_declaration),
          // `[manualfree][inline]`
          repeat(alias($._adjacent_attribute, $.attribute_declaration)),
          optional(terminator),
        ),
      ),

    _adjacent_attribute: ($) => seq(token.immediate("["), $.attribute_spec, repeat(seq(";", $.attribute_spec)), "]"),

    _leading_attribute: ($) =>
      seq(choice("@[", alias($._attribute_bracket, "[")), $.attribute_spec, repeat(seq(";", $.attribute_spec)), "]"),

    struct_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        choice(struct_keyword, union_keyword),
        field(
          "name",
          prec.dynamic(
            PREC.composite_literal,
            choice(
              $.type_identifier,
              alias($.type_placeholder, $.type_identifier),
              // in order to parse builtin
              $.builtin_type,
              alias("C", $.type_identifier),
              alias($.identifier, $.type_identifier),
              alias($._lower_generic_type, $.generic_type),
              $.generic_type,
            ),
          ),
        ),
        optional($.implements_clause),
        $.struct_field_declaration_list,
      ),

    _lower_generic_type: ($) => seq(alias($.identifier, $.type_identifier), $.type_parameters),

    implements_clause: ($) =>
      seq("implements", comma_sep1(choice($.type_identifier, $.qualified_type, $.generic_type))),

    struct_field_declaration_list: ($) =>
      seq("{", repeat(seq(choice($.struct_field_scope, $.struct_field_declaration), optional(terminator))), "}"),

    struct_field_scope: ($) =>
      choice(
        seq(choice(pub_keyword, mut_keyword, seq(pub_keyword, mut_keyword), global_keyword), token.immediate(":")),
        // One token, so that a field may still be named `module`.
        "module:",
      ),

    struct_field_declaration: ($) =>
      prec.right(
        choice(
          seq(
            // `mut b int` sets the access of one field.
            optional(choice(pub_keyword, mut_keyword, seq(pub_keyword, mut_keyword))),
            field(
              "name",
              choice(
                $._field_identifier,
                alias($.type_identifier, $.field_identifier),
                alias(mut_keyword, $.field_identifier),
                alias(pub_keyword, $.field_identifier),
              ),
            ),
            field(
              "type",
              choice($._simple_type, $.option_type, $._generated_type, alias($._packed_array_type, $.type_initializer)),
            ),
            field("attributes", optional($.attribute_declaration)),
            optional(seq("=", field("default_value", $._expression))),
            optional(field("attributes", $.attribute_declaration)),
            optional(terminator),
          ),
          seq(
            field("type", choice($.type_identifier, $.qualified_type, $.generic_type, $._binded_type)),
            optional(seq("=", field("default_value", $._expression))),
            optional(field("attributes", alias($._at_attribute, $.attribute_declaration))),
            optional(terminator),
          ),
        ),
      ),

    // A bare `[` after an embedded type lists type arguments.
    _at_attribute: ($) => seq("@[", $.attribute_spec, repeat(seq(";", $.attribute_spec)), "]"),

    _binded_struct_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        choice(struct_keyword, union_keyword),
        field("name", prec.dynamic(PREC.composite_literal, $._binded_type)),
        alias($._binded_struct_field_declaration_list, $.struct_field_declaration_list),
      ),

    _binded_struct_field_declaration_list: ($) =>
      seq(
        "{",
        repeat(
          seq(
            choice($.struct_field_scope, alias($._binded_struct_field_declaration, $.struct_field_declaration)),
            optional(terminator),
          ),
        ),
        "}",
      ),

    _binded_struct_field_declaration: ($) =>
      prec.right(
        seq(
          field("name", choice($._field_identifier, alias($._old_identifier, $.field_identifier))),
          field("type", choice($._simple_type, $.option_type)),
          field("attributes", optional($.attribute_declaration)),
          optional(seq("=", field("default_value", $._expression))),
          optional(terminator),
        ),
      ),

    enum_declaration: ($) =>
      seq(
        optional($.attribute_list),
        optional(pub_keyword),
        enum_keyword,
        field(
          "name",
          choice(
            $.type_identifier,
            alias($.type_placeholder, $.type_identifier),
            alias($.identifier, $.type_identifier),
          ),
        ),
        optional(seq(as_keyword, field("backing_type", $.builtin_type))),
        $.enum_member_declaration_list,
      ),

    enum_member_declaration_list: ($) => seq("{", optional(seq(repeat(seq($.enum_member, optional(terminator))))), "}"),

    enum_member: ($) =>
      seq(
        field("name", $.identifier),
        optional(seq("=", field("value", $._expression))),
        optional(field("attributes", $.attribute_declaration)),
      ),

    type_selector_expression: ($) =>
      prec(
        PREC.primary,
        seq(
          field("type", optional(choice($.type_placeholder, $.type_identifier))),
          ".",
          field("field_name", choice($._reserved_identifier, $.identifier, $.comptime_identifier)),
        ),
      ),

    interface_declaration: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        optional(pub_keyword),
        interface_keyword,
        field(
          "name",
          choice(
            $.type_identifier,
            alias($.type_placeholder, $.type_identifier),
            alias($.identifier, $.type_identifier),
            $.generic_type,
            $._binded_type,
          ),
        ),
        optional($.implements_clause),
        $.interface_spec_list,
      ),

    interface_spec_list: ($) =>
      seq(
        "{",
        optional(
          repeat(
            seq(
              choice(
                $.struct_field_declaration,
                seq(optional(field("attributes", $.attribute_declaration)), $.interface_spec),
                $.interface_field_scope,
              ),
              optional(terminator),
            ),
          ),
        ),
        "}",
      ),

    interface_field_scope: ($) => seq(mut_keyword, token.immediate(":")),

    interface_spec: ($) =>
      prec.right(
        seq(
          field("name", $._field_identifier),
          field("parameters", choice($.parameter_list, $.type_only_parameter_list)),
          field("result", optional(choice($._type, $._generated_type))),
        ),
      ),

    hash_statement: ($) =>
      seq(
        field("attributes", optional($.attribute_list)),
        "#",
        optional(token.immediate(repeat1(/.|\\\r?\n/))),
        terminator,
      ),

    module_clause: ($) =>
      seq(field("attributes", optional($.attribute_list)), "module", alias($.identifier, $.module_identifier)),

    import_declaration: ($) =>
      prec.right(
        PREC.resolve,
        seq(
          import_keyword,
          // Adds a space in order to avoid import_path
          // getting parsed on other lines
          " ",
          field("path", $.import_path),
          optional(
            seq(
              // Same as well for aliases and symbols. Although
              // the contents inside the braces are allowed as per testing.
              " ",
              choice(
                seq(field("alias", $.import_alias), optional(seq(" ", field("symbols", $.import_symbols)))),
                field("symbols", $.import_symbols),
              ),
            ),
          ),
        ),
      ),

    import_path: ($) => token.immediate(seq(letter, repeat(choice(letter, unicode_digit, ".")))),

    import_symbols: ($) => seq(token.immediate("{"), $.import_symbols_list, optional(","), "}"),

    import_symbols_list: ($) => comma_sep1(choice($.identifier, alias($.type_identifier, $.identifier))),

    import_alias: ($) => seq("as", " ", field("name", alias($.immediate_identifier, $.module_identifier))),

    match_expression: ($) =>
      seq(
        match_keyword,
        field("condition", choice($._expression, $.mutable_expression)),
        "{",
        repeat($.expression_case),
        optional($.default_case),
        "}",
        optional($.or_block),
      ),

    case_list: ($) =>
      comma_sep1(
        choice(
          $._expression,
          $._simple_type,
          $.option_type,
          $.comptime_identifier,
          alias($._comptime_type, $.comptime_identifier),
          alias($._definite_range, $.range),
        ),
      ),

    expression_case: ($) => seq(field("value", $.case_list), field("consequence", $.block)),

    default_case: ($) => seq(else_keyword, field("consequence", $.block)),

    select_expression: ($) =>
      seq(
        select_keyword,
        field("selected_variables", optional($.expression_list)),
        "{",
        // A timeout branch may come before a receive.
        repeat(choice($.select_branch, $.select_default_branch)),
        "}",
      ),

    select_branch: ($) =>
      seq(
        choice(
          $.short_var_declaration,
          $.send_statement,
          $.assignment_statement,
          alias($._receive, $.unary_expression),
        ),
        $.block,
      ),

    _receive: ($) => prec(PREC.unary, seq(field("operator", "<-"), field("operand", $._expression))),

    select_default_branch: ($) =>
      seq(choice(prec(PREC.primary, seq(optional(">"), $._expression)), else_keyword), $.block),

    lock_expression: ($) =>
      seq(
        choice(lock_keyword, rlock_keyword),
        field("locked_variables", optional($.expression_list)),
        repeat(seq(";", choice(lock_keyword, rlock_keyword), field("locked_variables", $.expression_list))),
        field("body", $.block),
      ),
  },
});

function comp_time(rule) {
  return seq("$", rule);
}

function comma_sep1(rules) {
  return seq(rules, repeat(seq(",", rules)));
}

function comma_sep(rule) {
  return optional(comma_sep1(rule));
}

function interpolated_string($, opening, quote) {
  const content = quote === "'" ? /[^'\\$]+/ : /[^"\\$]+/;
  return seq(
    opening,
    repeat(
      choice(
        token.immediate(prec(1, content)),
        $.escape_sequence,
        $.string_interpolation,
        // A `$` that starts no interpolation.
        token.immediate("$"),
      ),
    ),
    token.immediate(quote),
  );
}
