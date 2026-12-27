"""Validate JSON and explain common mistakes in plain language."""

from __future__ import annotations

import json
from typing import Any, List, Optional, Tuple

# Deep enough for ordinary documents, including hundreds of nested arrays or
# objects, without building unbounded Python structures from hostile input.
MAX_DEPTH = 10000


class JsonIssue(Exception):
    """A JSON problem with a 1-based line and column."""

    def __init__(self, message: str, line: int, column: int, source: str) -> None:
        super().__init__(message)
        self.message = message
        self.line = line
        self.column = column
        self.source = source

    def format(self) -> str:
        lines = [
            "Invalid JSON at line {0}, column {1}.".format(self.line, self.column),
            self.message,
        ]
        snippet = _snippet(self.source, self.line, self.column)
        if snippet:
            lines.append("")
            lines.extend(snippet)
        return "\n".join(lines)


class JsonTooDeep(Exception):
    """Raised when nesting exceeds MAX_DEPTH."""

    def __init__(self, depth: int = MAX_DEPTH) -> None:
        super().__init__("JSON is too deeply nested.")
        self.depth = depth


def parse_json(text: str) -> Any:
    """Return the parsed value, or raise JsonIssue or JsonTooDeep."""
    if text.startswith("\ufeff"):
        text = text[1:]
    if not text.strip():
        raise JsonIssue(
            "The input is empty. JSON needs a value such as an object, array, string, number, true, false, or null.",
            1,
            1,
            text,
        )
    parser = _Parser(text)
    value = parser.parse_document()
    return value


def format_json(value: Any, minify: bool = False, sort_keys: bool = False) -> str:
    return _dump(value, minify=minify, sort_keys=sort_keys)


def check_and_format(
    text: str, minify: bool = False, sort_keys: bool = False
) -> Tuple[Any, str]:
    value = parse_json(text)
    return value, format_json(value, minify=minify, sort_keys=sort_keys)


def _snippet(source: str, line: int, column: int) -> Optional[list]:
    rows = source.splitlines()
    if line < 1 or line > len(rows):
        return None
    text = rows[line - 1].replace("\t", " ")
    caret_at = max(column - 1, 0)
    if caret_at > len(text):
        caret_at = len(text)
    if len(text) > 200:
        start = max(caret_at - 40, 0)
        end = min(start + 80, len(text))
        text = text[start:end]
        caret_at = caret_at - start
    return ["  " + text, "  " + (" " * caret_at) + "^"]


def _dump(value: Any, minify: bool, sort_keys: bool) -> str:
    """Serialize JSON iteratively so deep nesting cannot overflow the stack."""
    chunks: List[str] = []
    stack: List[Tuple[Any, ...]] = [("value", value, 0)]
    indent_unit = "" if minify else "  "
    colon = ":" if minify else ": "

    while stack:
        task = stack.pop()
        if task[0] == "text":
            chunks.append(task[1])
            continue
        current = task[1]
        depth = task[2]
        if depth > MAX_DEPTH:
            raise JsonTooDeep(depth)
        if isinstance(current, dict):
            items = list(current.items())
            if sort_keys:
                items.sort(key=lambda item: item[0])
            pieces: List[Tuple[Any, ...]] = [("text", "{")]
            if items:
                if not minify:
                    pieces.append(("text", "\n" + indent_unit * (depth + 1)))
                for index, (key, child) in enumerate(items):
                    if index:
                        sep = "," if minify else ",\n" + indent_unit * (depth + 1)
                        pieces.append(("text", sep))
                    pieces.append(("text", json.dumps(str(key), ensure_ascii=False) + colon))
                    pieces.append(("value", child, depth + 1))
                if not minify:
                    pieces.append(("text", "\n" + indent_unit * depth))
            pieces.append(("text", "}"))
            stack.extend(reversed(pieces))
            continue
        if isinstance(current, list):
            pieces = [("text", "[")]
            if current:
                if not minify:
                    pieces.append(("text", "\n" + indent_unit * (depth + 1)))
                for index, child in enumerate(current):
                    if index:
                        sep = "," if minify else ",\n" + indent_unit * (depth + 1)
                        pieces.append(("text", sep))
                    pieces.append(("value", child, depth + 1))
                if not minify:
                    pieces.append(("text", "\n" + indent_unit * depth))
            pieces.append(("text", "]"))
            stack.extend(reversed(pieces))
            continue
        chunks.append(_dump_scalar(current))
    return "".join(chunks)


def _dump_scalar(value: Any) -> str:
    if value is True:
        return "true"
    if value is False:
        return "false"
    if value is None:
        return "null"
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, int) and not isinstance(value, bool):
        return str(value)
    if isinstance(value, float):
        return json.dumps(value, ensure_ascii=False)
    raise TypeError("Unsupported JSON value.")


class _Frame:
    def __init__(self, kind: str) -> None:
        self.kind = kind
        self.items: List[Any] = []
        self.obj = {}
        self.key: Optional[str] = None
        self.state = "start"


class _Parser:
    def __init__(self, text: str) -> None:
        self.text = text
        self.index = 0
        self.line = 1
        self.column = 1

    def eof(self) -> bool:
        return self.index >= len(self.text)

    def peek(self) -> str:
        if self.eof():
            return ""
        return self.text[self.index]

    def advance(self) -> str:
        ch = self.text[self.index]
        self.index += 1
        if ch == "\n":
            self.line += 1
            self.column = 1
        else:
            self.column += 1
        return ch

    def fail(self, message: str, line: Optional[int] = None, column: Optional[int] = None) -> None:
        raise JsonIssue(message, line or self.line, column or self.column, self.text)

    def fail_here(self, message: str) -> None:
        self.fail(message, self.line, self.column)

    def skip_trivia(self) -> None:
        while not self.eof():
            ch = self.peek()
            if ch in (" ", "\t", "\r", "\n"):
                self.advance()
                continue
            if ch == "/" and self._starts_comment():
                self.fail_comment()
            break

    def _starts_comment(self) -> bool:
        nxt = self.text[self.index + 1] if self.index + 1 < len(self.text) else ""
        return nxt in ("/", "*")

    def fail_comment(self) -> None:
        if self.text.startswith("//", self.index):
            self.fail_here("JSON does not allow comments. Remove the // comment starting here.")
        self.fail_here("JSON does not allow comments. Remove the /* */ comment starting here.")

    def parse_document(self) -> Any:
        self.skip_trivia()
        value = self.parse_iterative()
        self.skip_trivia()
        if not self.eof():
            self.fail_here(_extra_message(self))
        return value

    def parse_iterative(self) -> Any:
        stack: List[_Frame] = []
        root: Any = None
        have_root = False
        expecting_value = True

        def attach(value: Any) -> None:
            nonlocal root, have_root
            if not stack:
                root = value
                have_root = True
                return
            frame = stack[-1]
            if frame.kind == "array":
                frame.items.append(value)
            else:
                frame.obj[frame.key] = value
            frame.state = "after_value"

        while True:
            if expecting_value:
                opened = self._begin_value()
                if opened is None:
                    attach(self._last_scalar)
                    expecting_value = False
                    continue
                if len(stack) + 1 > MAX_DEPTH:
                    raise JsonTooDeep(len(stack) + 1)
                stack.append(opened)
                expecting_value = self._prime_frame(opened)
                if not expecting_value:
                    finished = stack.pop()
                    attach(finished.items if finished.kind == "array" else finished.obj)
                continue

            if not stack:
                if not have_root:
                    self.fail_here(
                        "Expected a JSON value here: an object, array, string, number, true, false, or null."
                    )
                return root

            frame = stack[-1]
            self.skip_trivia()
            if frame.kind == "array":
                expecting_value = self._continue_array(frame)
            else:
                expecting_value = self._continue_object(frame)
            if not expecting_value and frame.state == "done":
                stack.pop()
                attach(frame.items if frame.kind == "array" else frame.obj)

    def _prime_frame(self, frame: _Frame) -> bool:
        """Return True if the next step is to parse a nested value."""
        self.skip_trivia()
        if frame.kind == "array":
            if self.peek() == "]":
                self.advance()
                frame.state = "done"
                return False
            if self.peek() == ",":
                self.fail_here("An array cannot start with a comma.")
            frame.state = "value"
            return True
        if self.peek() == "}":
            self.advance()
            frame.state = "done"
            return False
        if self.peek() == ",":
            self.fail_here("An object cannot start with a comma.")
        frame.state = "key"
        self._read_key(frame)
        frame.state = "value"
        return True

    def _continue_array(self, frame: _Frame) -> bool:
        ch = self.peek()
        if ch == ",":
            comma_line, comma_col = self.line, self.column
            self.advance()
            self.skip_trivia()
            if self.peek() == "]":
                self.fail(
                    "JSON does not allow a trailing comma before a closing bracket. Remove the comma after the last item.",
                    comma_line,
                    comma_col,
                )
            if self.peek() == ",":
                self.fail_here("An array cannot have two commas in a row.")
            if self.eof():
                self.fail_here("This array is missing its closing bracket.")
            frame.state = "value"
            return True
        if ch == "]":
            self.advance()
            frame.state = "done"
            return False
        if ch == "":
            self.fail_here("This array is missing its closing bracket.")
        if ch == "/":
            self.fail_comment()
        self.fail_here("Expected a comma or a closing bracket after this array item.")
        return False

    def _continue_object(self, frame: _Frame) -> bool:
        ch = self.peek()
        if ch == ",":
            comma_line, comma_col = self.line, self.column
            self.advance()
            self.skip_trivia()
            if self.peek() == "}":
                self.fail(
                    "JSON does not allow a trailing comma before a closing brace. Remove the comma after the last property.",
                    comma_line,
                    comma_col,
                )
            if self.peek() == ",":
                self.fail_here("An object cannot have two commas in a row.")
            if self.eof():
                self.fail_here("This object is missing its closing brace.")
            self._read_key(frame)
            frame.state = "value"
            return True
        if ch == "}":
            self.advance()
            frame.state = "done"
            return False
        if ch == "":
            self.fail_here("This object is missing its closing brace.")
        if ch == "/":
            self.fail_comment()
        self.fail_here("Expected a comma or a closing brace after this object property.")
        return False

    def _read_key(self, frame: _Frame) -> None:
        frame.key = self.parse_key()
        self.skip_trivia()
        if self.peek() != ":":
            if self.peek() == "=":
                self.fail_here("JSON uses a colon between a key and a value, not an equals sign.")
            self.fail_here("An object key must be followed by a colon.")
        self.advance()

    def _begin_value(self) -> Optional[_Frame]:
        self.skip_trivia()
        if self.eof():
            self.fail_here(
                "Expected a JSON value here: an object, array, string, number, true, false, or null."
            )
        ch = self.peek()
        if ch == "{":
            self.advance()
            return _Frame("object")
        if ch == "[":
            self.advance()
            return _Frame("array")
        self._last_scalar = self._parse_scalar()
        return None

    def _parse_scalar(self) -> Any:
        ch = self.peek()
        if ch == '"':
            return self.parse_string_value()
        if ch == "'":
            self.fail_here("JSON strings must use double quotes. Single quotes are not valid JSON.")
        if ch == "/" and self._starts_comment():
            self.fail_comment()
        if ch == "-" or ch.isdigit():
            return self.parse_number_value()
        if ch.isalpha() or ch == "_":
            word = self._read_word()
            if word == "true":
                return True
            if word == "false":
                return False
            if word == "null":
                return None
            if word in ("True", "False", "None"):
                self.fail(
                    'JSON uses true, false, and null in lowercase. "{0}" is not valid JSON.'.format(word),
                    self.line,
                    self.column - len(word),
                )
            if word in ("NaN", "Infinity", "undefined"):
                self.fail(
                    "{0} is not valid JSON. Use a number, or null if the value is missing.".format(word),
                    self.line,
                    self.column - len(word),
                )
            self.fail(
                "Unquoted values are not valid JSON. Put strings in double quotes, or use true, false, or null.",
                self.line,
                self.column - len(word),
            )
        if ch == "+":
            self.fail_here("JSON numbers cannot start with a plus sign.")
        if ch == ".":
            self.fail_here("JSON numbers need a digit before the decimal point, for example 0.5 rather than .5.")
        self.fail_here(
            "Expected a JSON value here: an object, array, string, number, true, false, or null."
        )
        return None

    def parse_key(self) -> str:
        self.skip_trivia()
        if self.eof():
            self.fail_here("This object is missing a key and its closing brace.")
        ch = self.peek()
        if ch == '"':
            return self.parse_string_value()
        if ch == "'":
            self.fail_here(
                "Object keys must use double quotes. Single quotes are not valid JSON."
            )
        if ch == "/" and self._starts_comment():
            self.fail_comment()
        if ch.isalpha() or ch == "_" or ch == "$":
            word = self._read_word()
            self.fail(
                "Object keys must be quoted strings. Unquoted keys such as {0} are not valid JSON.".format(
                    word
                ),
                self.line,
                self.column - len(word),
            )
        if ch == "}":
            self.fail_here("Expected an object key, not a closing brace.")
        self.fail_here("An object key must be a double-quoted string.")
        return ""

    def parse_string_value(self) -> str:
        start = self.index
        self.parse_string()
        return json.loads(self.text[start:self.index])

    def parse_string(self) -> None:
        start_line, start_col = self.line, self.column
        self.advance()  # opening quote
        while not self.eof():
            ch = self.advance()
            if ch == '"':
                return
            if ch == "\\":
                if self.eof():
                    self.fail("This string is missing its closing double quote.", start_line, start_col)
                esc = self.advance()
                if esc in '"\\/bfnrt':
                    continue
                if esc == "u":
                    for _ in range(4):
                        if self.eof() or self.peek() not in "0123456789abcdefABCDEF" or self.peek() == "":
                            self.fail_here(
                                "A Unicode escape must use four hex digits, for example \\u00e9."
                            )
                        self.advance()
                    continue
                self.fail(
                    "This string has an escape sequence JSON does not allow.",
                    self.line,
                    self.column - 1,
                )
            if ord(ch) < 0x20:
                self.fail(
                    "This string contains a raw control character. Escape it, for example as \\n.",
                    self.line,
                    max(self.column - 1, 1),
                )
        self.fail("This string is missing its closing double quote.", start_line, start_col)

    def parse_number_value(self) -> Any:
        start = self.index
        self.parse_number()
        return json.loads(self.text[start:self.index])

    def parse_number(self) -> None:
        start_line, start_col = self.line, self.column
        if self.peek() == "-":
            self.advance()
            if self.eof() or not (self.peek().isdigit()):
                self.fail("A minus sign must be followed by a JSON number.", start_line, start_col)
        if self.peek() == "0":
            self.advance()
            if self.peek().isdigit():
                self.fail(
                    "JSON numbers cannot have a leading zero.",
                    start_line,
                    start_col,
                )
        elif self.peek().isdigit():
            while self.peek().isdigit():
                self.advance()
        else:
            self.fail_here("Expected a JSON number.")
        if self.peek() == ".":
            self.advance()
            if not self.peek().isdigit():
                self.fail_here("A decimal point in a JSON number must be followed by a digit.")
            while self.peek().isdigit():
                self.advance()
        if self.peek() in ("e", "E"):
            self.advance()
            if self.peek() in ("+", "-"):
                self.advance()
            if not self.peek().isdigit():
                self.fail_here("An exponent in a JSON number must include a digit.")
            while self.peek().isdigit():
                self.advance()
        if self.peek() and (self.peek().isalpha() or self.peek() == "_"):
            self.fail_here("This is not a valid JSON number.")

    def _read_word(self) -> str:
        start = self.index
        while not self.eof() and (self.peek().isalnum() or self.peek() in ("_", "$")):
            self.advance()
        return self.text[start:self.index]


def _extra_message(parser: "_Parser") -> str:
    ch = parser.peek()
    if ch == "/":
        return "JSON does not allow comments. Remove the comment starting here."
    if ch == "'":
        return "JSON strings must use double quotes. Single quotes are not valid JSON."
    return "Unexpected extra text after the JSON value. A JSON document holds one value."
