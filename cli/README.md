# utilityhelm-json

`utilityhelm-json` is a small command-line JSON checker and formatter. It reads a file or stdin, validates JSON, and on failure explains the error in plain language with a line and column. It recognizes common mistakes such as trailing commas, comments, single quotes, and unquoted keys. Valid JSON can be pretty-printed or minified.

It uses only the Python standard library and supports Python 3.9 and later. The same job in the browser is the [UtilityHelm JSON formatter](https://utility.helmhubtools.com/tools/json-formatter/).

This package is MIT-licensed. The source lives in the [UtilityHelm repository](https://github.com/ivanmokrooussov-repository/utilityhelm). The live site is [https://utility.helmhubtools.com](https://utility.helmhubtools.com).

## Install

From a clone of the repository:

```bash
python3 -m pip install ./cli
```

Or run it without installing:

```bash
PYTHONPATH=cli/src python3 -m utilityhelm_json --help
```

## Usage

Pretty-print a file:

```bash
utilityhelm-json data.json
```

Read stdin:

```bash
printf '%s\n' '{"b":1,"a":[true,null]}' | utilityhelm-json
```

Minify, or sort object keys:

```bash
utilityhelm-json --minify data.json
utilityhelm-json --sort data.json
```

Validate only. The command prints nothing and exits 0 when the JSON is valid:

```bash
utilityhelm-json --check data.json
```

Invalid JSON is written to stderr, for example:

```text
Invalid JSON at line 1, column 8.
JSON does not allow a trailing comma before a closing brace. Remove the comma after the last property.

  {"b":1,}
         ^
```

Exit status is 0 for valid JSON, 1 for invalid JSON, and 2 for a usage error, a file error, or JSON nested more than 10,000 levels deep.

Pretty-print uses two-space indentation, matching the [JSON formatter](https://utility.helmhubtools.com/tools/json-formatter/). Python keeps integers exactly. The browser tool follows JavaScript number rules.

## Tests

```bash
python3 -m unittest discover -s cli/tests -v
```

## Build

```bash
python3 -m pip install build
python3 -m build cli
```

The wheel and sdist are written to `cli/dist`.
