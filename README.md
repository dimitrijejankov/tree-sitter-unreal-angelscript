# tree-sitter-unreal-angelscript

A Tree-sitter grammar for Unreal AngelScript, the scripting language used in Unreal Engine.

## Overview

This grammar provides syntax parsing for Unreal AngelScript files (`.as`), enabling advanced language features such as:

- Syntax highlighting
- Code folding
- Code navigation
- Structure-based queries
- Accurate tokenization for IDE features

## Features

The grammar supports the full Unreal AngelScript language including:

- Variables and data types (primitive types, templates, references)
- Functions and function signatures with Unreal's UFUNCTION macros
- Classes and structs with Unreal's UCLASS and USTRUCT macros
- Properties with Unreal's UPROPERTY macros
- Enums with Unreal's UENUM macros
- Control flow statements (if, while, for, foreach, switch)
- Expressions (arithmetic, logical, ternary)
- Member access and method calls
- Casting operations
- Namespaces
- Delegates and events
- Comments and documentation

## Installation

### Prerequisites

- Node.js (version 14 or higher)
- npm
- Python 2.7 (for node-gyp)
- A C++ compiler toolchain

### Build from Source

1. Clone this repository:
   ```bash
   git clone https://github.com/unreal-engine/vscode-unreal-angelscript.git
   cd vscode-unreal-angelscript/tree-sitter-unreal-angelscript
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Generate the parser:
   ```bash
   npm run generate
   ```

4. Build the parser:
   ```bash
   npm run build
   ```

## Testing

Run the test suite:
```bash
npm test
```

The test suite uses the files in the `corpus` directory to verify that the parser correctly handles various language constructs. Test files use the tree-sitter test format with expected parse trees.

### Test Structure

Each test file in the `corpus` directory contains:
- Input code examples
- Expected parse trees

To add a new test:
1. Create a new `.txt` file in the `corpus` directory
2. Add test sections with this format:
   ```
   ====
   Test Name
   ====

   [Code to parse]

   ---
   
   [Expected parse tree]
   ```

3. Run `npm test` to verify


## Grammar Structure

The grammar is defined in `grammar.js` using the tree-sitter grammar DSL. Key components include:

- **Declarations**: Variables, functions, classes, structs, enums, namespaces
- **Statements**: Control flow, expressions, blocks
- **Expressions**: Binary, unary, ternary, member access, method calls
- **Unreal Macros**: Special handling for UCLASS, UFUNCTION, UPROPERTY, etc.
- **Types**: Primitive types, custom types, template types, reference types

The grammar follows a hierarchical structure that mirrors the language's syntax, with proper precedence rules for expressions and appropriate field naming for easy navigation.

## Contributing

To contribute to this grammar:

1. Fork the repository
2. Make your changes
3. Add tests for new features in the `corpus` directory
4. Ensure all tests pass
5. Submit a pull request

## License

This project is licensed under the MIT License.
