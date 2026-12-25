#include "tree_sitter/parser.h"

#include <string.h>
#include <wctype.h>

// The scanner holds no state: strings are parsed by the grammar, and only the
// decisions that need lookahead are made here.
enum TokenType {
    AUTOMATIC_SEPARATOR,
    UNBRACED_INTERPOLATION_OPENING,
    INTERPOLATION_DOT,
    COMMENT,
    ATTRIBUTE_BRACKET,
    CONTINUED_AND,
    CONTINUED_OR,
    GENERIC_OPEN,
    ERROR_SENTINEL,
};

void *tree_sitter_v_external_scanner_create(void) { return NULL; }

void tree_sitter_v_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_v_external_scanner_serialize(void *payload, char *buffer) {
    (void)payload;
    (void)buffer;
    return 0;
}

void tree_sitter_v_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
    (void)payload;
    (void)buffer;
    (void)length;
}

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static bool is_name_start(int32_t c) { return iswalpha((wint_t)c) || c == '_'; }

static bool is_word(int32_t c) { return iswalnum((wint_t)c) || c == '_'; }

// Whether the word starting here continues the expression on the previous line.
static bool starts_with_continuation_word(TSLexer *lexer) {
    char word[6] = {0};
    unsigned length = 0;
    while (is_word(lexer->lookahead) && length < sizeof(word) - 1) {
        word[length++] = lexer->lookahead < 128 ? (char)lexer->lookahead : '?';
        advance(lexer);
    }
    if (is_word(lexer->lookahead)) {
        return false;
    }
    // `is: 4` is a key of a map.
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
        advance(lexer);
    }
    if (lexer->lookahead == ':') {
        return false;
    }
    return strcmp(word, "else") == 0 || strcmp(word, "or") == 0 || strcmp(word, "in") == 0 ||
           strcmp(word, "is") == 0 || strcmp(word, "as") == 0;
}

// Whether `name:` follows a `.`: an enum key of a map, not a method of the previous line.
static bool starts_enum_key(TSLexer *lexer) {
    if (!is_name_start(lexer->lookahead)) {
        return false;
    }
    while (is_word(lexer->lookahead)) {
        advance(lexer);
    }
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
        advance(lexer);
    }
    if (lexer->lookahead != ':') {
        return false;
    }
    advance(lexer);
    return lexer->lookahead != '=';
}

// Whether a new line starting here begins a new statement. The token end is
// already marked, so advancing only looks ahead.
static bool starts_statement(TSLexer *lexer) {
    int32_t first = lexer->lookahead;
    if (is_word(first)) {
        return !starts_with_continuation_word(lexer);
    }
    switch (first) {
    case '.':
        advance(lexer);
        return lexer->lookahead == '.' || starts_enum_key(lexer);
    case '$':
        // `$else` on its own line continues the `$if` before it.
        advance(lexer);
        return !starts_with_continuation_word(lexer);
    case '&':
        advance(lexer);
        return lexer->lookahead != '&';
    case '+':
    case '-':
    case '*':
        // `* b` continues a wrapped expression, `*b = 1` is a statement.
        advance(lexer);
        return lexer->lookahead != ' ' && lexer->lookahead != '=';
    case '/':
        advance(lexer);
        return lexer->lookahead == '/' || lexer->lookahead == '*';
    case '<':
        advance(lexer);
        return lexer->lookahead == '-';
    case '!':
        advance(lexer);
        if (lexer->lookahead == '=') {
            return false;
        }
        return !starts_with_continuation_word(lexer);
    case '(':
        // `name` with the arguments of a struct parameter on the next lines: `(\n field: value`.
        advance(lexer);
        if (lexer->lookahead != '\n' && lexer->lookahead != '\r') {
            return true;
        }
        while (iswspace((wint_t)lexer->lookahead)) {
            advance(lexer);
        }
        return !starts_enum_key(lexer);
    case '|':
    case '=':
    case '>':
    case '%':
    case '^':
    case '?':
    case ',':
    case ']':
        return false;
    default:
        return true;
    }
}

// Line comments, and block comments, which nest in V.
static bool scan_comment(TSLexer *lexer) {
    advance(lexer);
    if (lexer->lookahead == '/') {
        while (!lexer->eof(lexer) && lexer->lookahead != '\n' && lexer->lookahead != '\r') {
            advance(lexer);
        }
        return true;
    }
    if (lexer->lookahead != '*') {
        return false;
    }
    advance(lexer);
    unsigned depth = 1;
    while (depth > 0 && !lexer->eof(lexer)) {
        int32_t c = lexer->lookahead;
        advance(lexer);
        if (c == '*' && lexer->lookahead == '/') {
            advance(lexer);
            depth--;
        } else if (c == '/' && lexer->lookahead == '*') {
            advance(lexer);
            // `/*/` closes the comment it stands in rather than opening a nested one.
            if (lexer->lookahead == '/') {
                advance(lexer);
                depth--;
            } else {
                depth++;
            }
        }
    }
    return true;
}

// Longest attribute looked through; a longer bracket is read as an array.
enum { ATTRIBUTE_LIMIT = 1024 };

// Moves past the `]` that closes a `[` already read. `*length` bounds the whole run of brackets.
static bool skip_bracket(TSLexer *lexer, unsigned *length) {
    unsigned depth = 1;
    int32_t quote = 0;
    for (; depth > 0; (*length)++) {
        if (*length >= ATTRIBUTE_LIMIT || lexer->eof(lexer)) {
            return false;
        }
        int32_t c = lexer->lookahead;
        advance(lexer);
        if (quote != 0) {
            if (c == '\\' && !lexer->eof(lexer)) {
                advance(lexer);
            } else if (c == quote) {
                quote = 0;
            }
        } else if (c == '\'' || c == '"') {
            quote = c;
        } else if (c == '[') {
            depth++;
        } else if (c == ']') {
            depth--;
        }
    }
    return true;
}

// A bare `[` opens an attribute when the next line holds a declaration, a `#` line or another attribute.
static bool scan_attribute_bracket(TSLexer *lexer) {
    advance(lexer);
    lexer->mark_end(lexer);
    unsigned length = 0;
    if (!skip_bracket(lexer, &length)) {
        return false;
    }
    // Attributes may share a line: `[manualfree][inline]`.
    while (lexer->lookahead == '[') {
        advance(lexer);
        if (!skip_bracket(lexer, &length)) {
            return false;
        }
    }
    // The declaration starts a new line, which tells this from `a[i][0]`.
    bool newline = false;
    for (;;) {
        while (iswspace((wint_t)lexer->lookahead)) {
            newline = newline || lexer->lookahead == '\n';
            advance(lexer);
        }
        if (lexer->lookahead != '/') {
            break;
        }
        if (!scan_comment(lexer)) {
            return false;
        }
    }
    if (!newline) {
        return false;
    }
    lexer->result_symbol = ATTRIBUTE_BRACKET;
    if (lexer->lookahead == '#' || lexer->lookahead == '@' || lexer->lookahead == '[') {
        return true;
    }

    char word[10] = {0};
    for (unsigned i = 0; is_word(lexer->lookahead) && i < sizeof(word) - 1; i++) {
        word[i] = lexer->lookahead < 128 ? (char)lexer->lookahead : '?';
        advance(lexer);
    }
    static const char *const declarations[] = {"fn",   "pub",       "struct", "union",    "enum",
                                               "type", "interface", "const",  "__global", "module"};
    for (unsigned i = 0; i < sizeof(declarations) / sizeof(declarations[0]); i++) {
        if (strcmp(word, declarations[i]) == 0) {
            return !is_word(lexer->lookahead);
        }
    }
    return false;
}

// Longest type argument list looked through.
enum { GENERIC_LIMIT = 256 };

// Whether the `<` here opens type arguments: a `>` closes it with only types between, which `i<n` and
// `a<b && c>d` do not have. A line may break only after `<` or `,`.
static bool scan_generic_open(TSLexer *lexer) {
    advance(lexer);
    lexer->mark_end(lexer);
    if (lexer->lookahead == '<' || lexer->lookahead == '=' || lexer->lookahead == '-') {
        return false;
    }
    unsigned angles = 1;
    unsigned parens = 0;
    int32_t previous = '<';
    // The character before `previous`, which tells the `&&T` of a type from `b && c`.
    int32_t earlier = '<';
    for (unsigned length = 0; length < GENERIC_LIMIT && !lexer->eof(lexer); length++) {
        int32_t c = lexer->lookahead;
        if (c == '>') {
            if (previous == '<' || previous == ',') {
                return false;
            }
            if (--angles == 0) {
                return parens == 0;
            }
        } else if (c == '<') {
            angles++;
        } else if (c == '(') {
            parens++;
        } else if (c == ')') {
            if (parens == 0) {
                return false;
            }
            parens--;
        } else if (c == '&') {
            if (previous == '&' && earlier != '<' && earlier != ',') {
                return false;
            }
        } else if (c == '/') {
            if (!scan_comment(lexer)) {
                return false;
            }
            continue;
        } else if (c == '\n' || c == '\r') {
            if (previous != '<' && previous != ',') {
                return false;
            }
        } else if (!is_word(c) && c != ' ' && c != '\t' && c != ',' && c != '.' && c != '[' && c != ']' && c != '?' &&
                   c != '!') {
            return false;
        }
        advance(lexer);
        if (!iswspace((wint_t)c)) {
            earlier = previous;
            previous = c;
        }
    }
    return false;
}

bool tree_sitter_v_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    (void)payload;

    // `.` continues `$name` only when a field name follows.
    if (valid_symbols[INTERPOLATION_DOT] && !valid_symbols[ERROR_SENTINEL] && lexer->lookahead == '.') {
        advance(lexer);
        lexer->result_symbol = INTERPOLATION_DOT;
        return is_name_start(lexer->lookahead);
    }

    // Inside a string body nothing is skipped and nothing is a comment.
    if (valid_symbols[UNBRACED_INTERPOLATION_OPENING] && !valid_symbols[ERROR_SENTINEL]) {
        if (lexer->lookahead != '$') {
            return false;
        }
        advance(lexer);
        lexer->result_symbol = UNBRACED_INTERPOLATION_OPENING;
        return is_name_start(lexer->lookahead);
    }

    if (valid_symbols[GENERIC_OPEN] && !valid_symbols[ERROR_SENTINEL] && lexer->lookahead == '<') {
        lexer->result_symbol = GENERIC_OPEN;
        return scan_generic_open(lexer);
    }

    // Where a separator precedes `[` it stays on the previous line, so that the next scan still sees the
    // line break that an attribute needs.
    lexer->mark_end(lexer);
    bool newline = false;
    while (iswspace((wint_t)lexer->lookahead)) {
        newline = newline || lexer->lookahead == '\n';
        lexer->advance(lexer, true);
    }

    if (newline && !valid_symbols[ERROR_SENTINEL] &&
        ((lexer->lookahead == '&' && valid_symbols[CONTINUED_AND]) ||
         (lexer->lookahead == '|' && valid_symbols[CONTINUED_OR]))) {
        int32_t first = lexer->lookahead;
        lexer->mark_end(lexer);
        advance(lexer);
        if (lexer->lookahead != first) {
            // `&q` starts a statement.
            lexer->result_symbol = AUTOMATIC_SEPARATOR;
            return first == '&' && valid_symbols[AUTOMATIC_SEPARATOR];
        }
        advance(lexer);
        lexer->mark_end(lexer);
        lexer->result_symbol = first == '&' ? CONTINUED_AND : CONTINUED_OR;
        return true;
    }

    if (newline && valid_symbols[AUTOMATIC_SEPARATOR]) {
        if (!(valid_symbols[ATTRIBUTE_BRACKET] && lexer->lookahead == '[')) {
            lexer->mark_end(lexer);
        }
        lexer->result_symbol = AUTOMATIC_SEPARATOR;
        return starts_statement(lexer);
    }

    // A `[` that follows other code on its line indexes it or lists type arguments.
    if (valid_symbols[ATTRIBUTE_BRACKET] && !valid_symbols[ERROR_SENTINEL] && lexer->lookahead == '[' &&
        (newline || lexer->get_column(lexer) == 0)) {
        return scan_attribute_bracket(lexer);
    }

    if (valid_symbols[COMMENT] && lexer->lookahead == '/') {
        lexer->result_symbol = COMMENT;
        bool found = scan_comment(lexer);
        lexer->mark_end(lexer);
        return found;
    }

    return false;
}
