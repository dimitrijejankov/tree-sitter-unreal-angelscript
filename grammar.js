module.exports = grammar({
  name: "unreal_angelscript",

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.identifier,

  conflicts: ($) => [
    [$.template_type, $.primary_expression],
    [$.custom_type, $.primary_expression],
    [$._type, $.primary_expression],
    [$.primary_expression, $.named_argument],
    [$._for_init, $.variable_declaration_inline],
    [$.access_declaration, $.access_specifier],
  ],

  rules: {
    program: ($) => repeat($._definition),

    _definition: ($) =>
      choice(
        $.class_declaration,
        $.struct_declaration,
        $.enum_declaration,
        $.delegate_declaration,
        $.event_declaration,
        $.global_function_declaration,
        $.variable_declaration,
        $.import_statement,
        $.namespace_declaration,
        $.preprocessor_directive,
      ),

    // Preprocessor directives (#if, #endif, #else, etc.)
    preprocessor_directive: ($) => token(seq("#", /[^\r\n]*/)),

    comment: ($) =>
      token(
        choice(seq("//", /.*/), seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),
      ),

    identifier: ($) => /[a-zA-Z_][a-zA-Z0-9_]*/,

    _type: ($) => choice($.primitive_type, $.template_type, $.custom_type),

    primitive_type: ($) =>
      choice(
        "bool",
        "int",
        "int8",
        "int16",
        "int32",
        "int64",
        "uint",
        "uint8",
        "uint16",
        "uint32",
        "uint64",
        "float",
        "float32",
        "float64",
        "double",
        "void",
      ),

    custom_type: ($) => $.identifier,

    template_type: ($) =>
      seq($.identifier, "<", $._type, repeat(seq(",", $._type)), ">"),

    // Import statement
    import_statement: ($) =>
      seq("import", $.identifier, repeat(seq(".", $.identifier))),

    // Namespace declaration
    namespace_declaration: ($) =>
      seq(
        "namespace",
        $.identifier,
        repeat(seq("::", $.identifier)),
        optional(seq("{", repeat($._namespace_member), "}")),
      ),

    _namespace_member: ($) =>
      choice(
        $.variable_declaration,
        $.global_function_declaration,
        $.class_declaration,
        $.struct_declaration,
        $.enum_declaration,
      ),

    // Delegate declaration
    delegate_declaration: ($) =>
      seq(
        "delegate",
        field("return_type", $._type),
        field("name", $.identifier),
        "(",
        optional($.parameter_list),
        ")",
        optional(";"),
      ),

    // Event declaration
    event_declaration: ($) =>
      seq(
        "event",
        field("return_type", $._type),
        field("name", $.identifier),
        "(",
        optional($.parameter_list),
        ")",
        optional(";"),
      ),

    // Unreal Macros
    uclass_macro: ($) =>
      seq("UCLASS", "(", optional($.macro_argument_list), ")"),

    ustruct_macro: ($) =>
      seq("USTRUCT", "(", optional($.macro_argument_list), ")"),

    uenum_macro: ($) => seq("UENUM", "(", optional($.macro_argument_list), ")"),

    ufunction_macro: ($) =>
      seq("UFUNCTION", "(", optional($.macro_argument_list), ")"),

    uproperty_macro: ($) =>
      seq("UPROPERTY", "(", optional($.macro_argument_list), ")"),

    macro_argument_list: ($) =>
      seq($.macro_argument, repeat(seq(",", $.macro_argument))),

    macro_argument: ($) =>
      seq(
        $.identifier,
        optional(
          seq(
            "=",
            choice(
              $.macro_argument_value,
              seq("(", optional($.macro_argument_list), ")"),
            ),
          ),
        ),
      ),

    macro_argument_value: ($) =>
      choice(
        $._literal,
        // Handle things like Class1|Class2 or Namespace::Value
        seq($.identifier, repeat(seq(choice("|", "::"), $.identifier))),
      ),

    // Classes
    class_declaration: ($) =>
      seq(
        optional($.uclass_macro),
        "class",
        field("name", $.identifier),
        optional(seq(":", field("parent", $.custom_type))),
        "{",
        repeat($._class_member),
        "}",
        optional(";"),
      ),

    _class_member: ($) =>
      choice(
        $.function_declaration,
        $.property_declaration,
        $.default_statement,
        $.access_declaration,
        $.constructor_declaration,
        $.destructor_declaration,
      ),

    // Constructor declaration
    constructor_declaration: ($) =>
      seq(
        field("name", $.identifier),
        "(",
        optional($.parameter_list),
        ")",
        choice($.function_body, ";"),
      ),

    // Destructor declaration
    destructor_declaration: ($) =>
      seq(
        "~",
        field("name", $.identifier),
        "(",
        ")",
        choice($.function_body, ";"),
      ),

    // Access declarations (e.g., access Internal = private, UClass;)
    access_declaration: ($) =>
      choice(
        // Full access declaration: access Name = private, Class1 (modifier), Class2;
        seq(
          "access",
          field("name", $.identifier),
          "=",
          $.access_specifier_base,
          repeat(seq(",", $.access_class_entry)),
          ";",
        ),
        // Access specifier usage: access:Name
        seq("access", ":", field("name", $.identifier)),
      ),

    access_class_entry: ($) =>
      seq(
        choice($.identifier, "*"),
        optional(seq("(", $.identifier, repeat(seq(",", $.identifier)), ")")),
      ),

    access_specifier_base: ($) => choice("private", "protected", "public"),

    // Structs
    struct_declaration: ($) =>
      seq(
        optional($.ustruct_macro),
        "struct",
        field("name", $.identifier),
        "{",
        repeat(choice($.property_declaration)),
        "}",
        optional(";"),
      ),

    // Enums
    enum_declaration: ($) =>
      seq(
        optional($.uenum_macro),
        "enum",
        field("name", $.identifier),
        "{",
        optional(
          seq($.enum_value, repeat(seq(",", $.enum_value)), optional(",")),
        ),
        "}",
        optional(";"),
      ),

    enum_value: ($) =>
      seq(
        field("name", $.identifier),
        optional(seq("=", $._expression)),
        optional($.umeta_macro),
      ),

    umeta_macro: ($) => seq("UMETA", "(", optional($.macro_argument_list), ")"),

    // Global Functions (functions outside of classes)
    global_function_declaration: ($) =>
      seq(
        optional($.ufunction_macro),
        optional(choice("mixin", "local")),
        field("return_type", $._type),
        field("name", $.identifier),
        "(",
        optional($.parameter_list),
        ")",
        optional($.function_qualifiers),
        $.function_body,
      ),

    // Functions (inside classes)
    function_declaration: ($) =>
      seq(
        // Access and UFUNCTION can appear in either order
        optional($.access_specifier),
        optional($.ufunction_macro),
        optional($.access_specifier),
        field("return_type", $._type),
        field("name", $.identifier),
        "(",
        optional($.parameter_list),
        ")",
        optional($.function_qualifiers),
        choice($.function_body, ";"),
      ),

    function_qualifiers: ($) =>
      repeat1(choice("const", "final", "override", "property")),

    access_specifier: ($) =>
      choice("private", "protected", seq("access", ":", $.identifier)),

    function_body: ($) => seq("{", repeat($._statement), "}"),

    // Properties
    property_declaration: ($) =>
      seq(
        // Access and UPROPERTY can appear in either order, or both
        optional($.access_specifier),
        optional($.uproperty_macro),
        optional($.access_specifier),
        field("type", $._type),
        field("name", $.identifier),
        optional(seq("=", field("value", $._expression))),
        ";",
      ),

    // Default statement (for setting parent class defaults)
    default_statement: ($) => seq("default", $._expression, ";"),

    // Parameters
    parameter_list: ($) => seq($.parameter, repeat(seq(",", $.parameter))),

    parameter: ($) =>
      seq(
        optional("const"),
        field("type", $._type),
        optional($.ref_qualifier),
        field("name", $.identifier),
        optional(seq("=", $._expression)),
      ),

    ref_qualifier: ($) => seq("&", optional(choice("in", "out", "inout"))),

    // Statements
    _statement: ($) =>
      choice(
        $.expression_statement,
        $.variable_declaration,
        $.if_statement,
        $.switch_statement,
        $.for_statement,
        $.foreach_statement,
        $.while_statement,
        $.return_statement,
        $.break_statement,
        $.continue_statement,
        $.block_statement,
      ),

    block_statement: ($) => seq("{", repeat($._statement), "}"),

    variable_declaration: ($) =>
      seq(
        optional("const"),
        $._type,
        optional($.ref_qualifier),
        $.identifier,
        optional(seq("=", $._expression)),
        ";",
      ),

    // Inline variable declaration (for for-loop init, no semicolon)
    variable_declaration_inline: ($) =>
      seq(
        optional("const"),
        $._type,
        optional($.ref_qualifier),
        $.identifier,
        optional(seq("=", $._expression)),
      ),

    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          "(",
          field("condition", $._expression),
          ")",
          field("consequence", $._statement),
          optional(seq("else", field("alternative", $._statement))),
        ),
      ),

    switch_statement: ($) =>
      seq(
        "switch",
        "(",
        field("value", $._expression),
        ")",
        "{",
        repeat(choice($.case_statement, $.default_case)),
        "}",
      ),

    case_statement: ($) =>
      seq("case", field("value", $._expression), ":", repeat($._statement)),

    default_case: ($) => seq("default", ":", repeat($._statement)),

    for_statement: ($) =>
      seq(
        "for",
        "(",
        optional($._for_init),
        ";",
        optional($._expression),
        ";",
        optional($._for_update),
        ")",
        $._statement,
      ),

    _for_init: ($) =>
      seq(
        $.variable_declaration_inline,
        repeat(seq(",", choice($.variable_declaration_inline, $._expression))),
      ),

    _for_update: ($) => seq($._expression, repeat(seq(",", $._expression))),

    // Range-based for loop (foreach)
    foreach_statement: ($) =>
      seq(
        "for",
        "(",
        $._type,
        $.identifier,
        ":",
        $._expression,
        ")",
        $._statement,
      ),

    while_statement: ($) =>
      seq("while", "(", field("condition", $._expression), ")", $._statement),

    // Special Statements
    print_statement: ($) =>
      seq("Print", "(", commaSep($._expression), ")", ";"),

    log_statement: ($) => seq("Log", "(", commaSep($._expression), ")", ";"),

    return_statement: ($) =>
      seq("return", optional(field("value", $._expression)), ";"),

    break_statement: ($) => seq("break", ";"),

    continue_statement: ($) => seq("continue", ";"),

    // Expression Statement
    expression_statement: ($) => seq($._expression, ";"),

    // Expressions
    _expression: ($) =>
      choice(
        $.assignment_expression,
        $.ternary_expression,
        $.binary_expression,
        $.unary_expression,
        $.postfix_expression,
        $.call_expression,
        $.member_expression,
        $.subscript_expression,
        $.namespace_access,
        $.cast_expression,
        $.constructor_call,
        $.lambda_expression,
        $.primary_expression,
      ),

    primary_expression: ($) =>
      choice(
        $.identifier,
        $._literal,
        $.parenthesized_expression,
        $.this_expression,
      ),

    this_expression: ($) => "this",

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    // Namespace/Enum Member Access (::)
    namespace_access: ($) =>
      prec.left(
        15,
        seq(
          field("namespace", $.identifier),
          "::",
          field("member", $.identifier),
        ),
      ),

    // Cast Expression
    cast_expression: ($) =>
      seq("Cast", "<", $._type, ">", "(", $._expression, ")"),

    // Constructor Call
    constructor_call: ($) =>
      prec(14, seq($._type, "(", optional($.argument_list), ")")),

    // Lambda expression
    lambda_expression: ($) =>
      prec.right(
        seq(
          optional(seq("[", optional($.capture_list), "]")),
          "(",
          optional($.parameter_list),
          ")",
          optional(seq("->", $._type)),
          $.function_body,
        ),
      ),

    capture_list: ($) => seq($.capture, repeat(seq(",", $.capture))),

    capture: ($) => choice("this", seq(optional("&"), $.identifier)),

    // Literals
    _literal: ($) =>
      choice(
        $.integer_literal,
        $.float_literal,
        $.string_literal,
        $.name_literal,
        $.fstring_literal,
        $.boolean_literal,
        $.nullptr_literal,
      ),

    integer_literal: ($) =>
      token(
        choice(
          /0x[0-9a-fA-F]+/, // hex
          /0b[01]+/, // binary
          /0o[0-7]+/, // octal
          /\d+/, // decimal
        ),
      ),

    float_literal: ($) => token(/\d+\.\d*f?|\d*\.\d+f?|\d+f/),

    string_literal: ($) =>
      token(seq('"', repeat(choice(/[^"\\]/, /\\./)), '"')),

    name_literal: ($) =>
      token(seq("n", '"', repeat(choice(/[^"\\]/, /\\./)), '"')),

    fstring_literal: ($) =>
      token(seq("f", '"', repeat(choice(/[^"\\]/, /\\./)), '"')),

    boolean_literal: ($) => choice("true", "false"),

    nullptr_literal: ($) => "nullptr",

    // Assignment Expression
    assignment_expression: ($) =>
      prec.right(
        1,
        seq(
          field("left", $._expression),
          field(
            "operator",
            choice("=", "+=", "-=", "*=", "/=", "%=", "|=", "&=", "^="),
          ),
          field("right", $._expression),
        ),
      ),

    // Ternary Expression
    ternary_expression: ($) =>
      prec.right(
        2,
        seq(
          field("condition", $._expression),
          "?",
          field("consequence", $._expression),
          ":",
          field("alternative", $._expression),
        ),
      ),

    // Binary Expressions
    binary_expression: ($) =>
      choice(
        prec.left(3, seq($._expression, "||", $._expression)),
        prec.left(4, seq($._expression, "&&", $._expression)),
        prec.left(5, seq($._expression, "|", $._expression)),
        prec.left(6, seq($._expression, "^", $._expression)),
        prec.left(7, seq($._expression, "&", $._expression)),
        prec.left(8, seq($._expression, choice("==", "!="), $._expression)),
        prec.left(
          9,
          seq($._expression, choice("<", "<=", ">", ">="), $._expression),
        ),
        prec.left(10, seq($._expression, choice("<<", ">>"), $._expression)),
        prec.left(11, seq($._expression, choice("+", "-"), $._expression)),
        prec.left(12, seq($._expression, choice("*", "/", "%"), $._expression)),
      ),

    // Unary Expression (prefix)
    unary_expression: ($) =>
      prec.right(
        13,
        seq(choice("!", "-", "+", "~", "++", "--"), $._expression),
      ),

    // Postfix Expression
    postfix_expression: ($) =>
      prec.left(14, seq($._expression, choice("++", "--", "!"))),

    // Function Call
    call_expression: ($) =>
      prec.left(
        15,
        seq(
          field("function", $._expression),
          "(",
          optional($.argument_list),
          ")",
        ),
      ),

    argument_list: ($) => seq($._argument, repeat(seq(",", $._argument))),

    _argument: ($) => choice($.named_argument, $._expression),

    named_argument: ($) =>
      seq(field("name", $.identifier), "=", field("value", $._expression)),

    // Member Access
    member_expression: ($) =>
      prec.left(
        16,
        seq(
          field("object", $._expression),
          ".",
          field("property", $.identifier),
        ),
      ),

    // Subscript (array access)
    subscript_expression: ($) =>
      prec.left(16, seq($._expression, "[", $._expression, "]")),
  },
});

function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}

function commaSep(rule) {
  return optional(commaSep1(rule));
}
