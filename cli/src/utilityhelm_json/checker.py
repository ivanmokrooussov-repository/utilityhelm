"""Validate JSON and explain common mistakes in plain language."""

from __future__ import annotations

import json
from typing import Any, Optional, Tuple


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


def parse_json(text: str) -> Any:
    """Return the parsed value, or raise JsonIssue."""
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
    parser.skip_trivia()
    value_start = parser.index
    parser.parse_value()
    parser.skip_trivia()
    if not parser.eof():
        parser.fail_here(_extra_message(parser))
    try:
        return json.loads(text[value_start:], parse_constant=_reject_constant)
    except json.JSONDecodeError as error:
        raise JsonIssue(
            _plain_decode_message(error),
            error.lineno,
            error.colno,
            text,
        ) from error


def format_json(value: Any, minify: bool = False, sort_keys: bool = False) -> str:
    if minify:
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=sort_keys)
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=sort_keys)


def check_and_format(
    text: str, minify: bool = False, sort_keys: bool = False
) -> Tuple[Any, str]:
    value = parse_json(text)
    return value, format_json(value, minify=minify, sort_keys=sort_keys)


def _reject_constant(name: str) -> Any:
    raise ValueError(name)


def _plain_decode_message(error: json.JSONDecodeError) -> str:
    msg = error.msg
    if "Extra data" in msg:
        return "Unexpected extra text after the JSON value. A JSON document holds one value."
    if "Unterminated string" in msg:
        return "This string is missing its closing double quote."
    if "Invalid \\escape" in msg or "Invalid \\u" in msg:
        return "This string has an escape sequence JSON does not allow."
    if "Invalid control character" in msg:
        return "This string contains a raw control character. Escape it, for example as \\n."
    if "Expecting property name" in msg:
        return "An object key must be a double-quoted string."
    if "Expecting ':' delimiter" in msg:
        return "An object key must be followed by a colon."
    if "Expecting ',' delimiter" in msg:
        return "Expected a comma or the end of this object or array."
    if "Expecting value" in msg:
        return "Expected a JSON value here: an object, array, string, number, true, false, or null."
    return "This is not valid JSON: {0}.".format(msg)


def _extra_message(parser: "_Parser") -> str:
    ch = parser.peek()
    if ch == "/":
        return "JSON does not allow comments. Remove the comment starting here."
    if ch == "'":
        return "JSON strings must use double quotes. Single quotes are not valid JSON."
    return "Unexpected extra text after the JSON value. A JSON document holds one value."


def _snippet(source: str, line: int, column: int) -> Optional[list]:
    rows = source.splitlines()
    if line < 1 or line > len(rows):
        return None
    text = rows[line - 1].replace("\t", " ")
    caret_at = max(column - 1, 0)
    if caret_at > len(text):
        caret_at = len(text)
    return ["  " + text, "  " + (" " * caret_at) + "^"]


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

    def parse_value(self) -> None:
        self.skip_trivia()
        if self.eof():
            self.fail_here(
                "Expected a JSON value here: an object, array, string, number, true, false, or null."
            )
        ch = self.peek()
        if ch == "{":
            self.parse_object()
            return
        if ch == "[":
            self.parse_array()
            return
        if ch == '"':
            self.parse_string()
            return
        if ch == "'":
            self.fail_here("JSON strings must use double quotes. Single quotes are not valid JSON.")
        if ch == "/" and self._starts_comment():
            self.fail_comment()
        if ch == "-" or ch.isdigit():
            self.parse_number()
            return
        if ch.isalpha() or ch == "_":
            word = self._read_word()
            if word in ("true", "false", "null"):
                return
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
                'Unquoted values are not valid JSON. Put strings in double quotes, or use true, false, or null.',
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

    def parse_object(self) -> None:
        self.advance()  # {
        self.skip_trivia()
        if self.peek() == "}":
            self.advance()
            return
        if self.peek() == ",":
            self.fail_here("An object cannot start with a comma.")
        while True:
            self.parse_key()
            self.skip_trivia()
            if self.peek() != ":":
                if self.peek() == "=":
                    self.fail_here("JSON uses a colon between a key and a value, not an equals sign.")
                self.fail_here("An object key must be followed by a colon.")
            self.advance()
            self.parse_value()
            self.skip_trivia()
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
                continue
            if ch == "}":
                self.advance()
                return
            if ch == "":
                self.fail_here("This object is missing its closing brace.")
            if ch == "/":
                self.fail_comment()
            self.fail_here("Expected a comma or a closing brace after this object property.")

    def parse_key(self) -> None:
        self.skip_trivia()
        if self.eof():
            self.fail_here("This object is missing a key and its closing brace.")
        ch = self.peek()
        if ch == '"':
            self.parse_string()
            return
        if ch == "'":
            self.fail_here(
                "Object keys must use double quotes. Single quotes are not valid JSON."
            )
        if ch == "/" and self._starts_comment():
            self.fail_comment()
        if ch.isalpha() or ch == "_" or ch == "$":
            word = self._read_word()
            self.fail(
                'Object keys must be quoted strings. Unquoted keys such as {0} are not valid JSON.'.format(
                    word
                ),
                self.line,
                self.column - len(word),
            )
        if ch == "}":
            self.fail_here("Expected an object key, not a closing brace.")
        self.fail_here("An object key must be a double-quoted string.")

    def parse_array(self) -> None:
        self.advance()  # [
        self.skip_trivia()
        if self.peek() == "]":
            self.advance()
            return
        if self.peek() == ",":
            self.fail_here("An array cannot start with a comma.")
        while True:
            self.parse_value()
            self.skip_trivia()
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
                continue
            if ch == "]":
                self.advance()
                return
            if ch == "":
                self.fail_here("This array is missing its closing bracket.")
            if ch == "/":
                self.fail_comment()
            self.fail_here("Expected a comma or a closing bracket after this array item.")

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
