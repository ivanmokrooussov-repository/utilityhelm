import json
import unittest

from utilityhelm_json.checker import JsonIssue, check_and_format, format_json, parse_json


class ParseValidTests(unittest.TestCase):
    def test_object_array_and_primitives(self) -> None:
        self.assertEqual(parse_json('{"b":1,"a":[true,null]}'), {"b": 1, "a": [True, None]})
        self.assertEqual(parse_json("  [1, 2, 3]  "), [1, 2, 3])
        self.assertEqual(parse_json('"hello"'), "hello")
        self.assertEqual(parse_json("0"), 0)
        self.assertEqual(parse_json("-12.5e+2"), -1250.0)
        self.assertEqual(parse_json("1e2"), 100.0)
        self.assertEqual(parse_json("true"), True)
        self.assertEqual(parse_json("false"), False)
        self.assertEqual(parse_json("null"), None)

    def test_escapes_and_unicode(self) -> None:
        self.assertEqual(parse_json(r'"a\n\u00e9"'), "a\né")
        self.assertEqual(parse_json('{"café": "☕"}'), {"café": "☕"})

    def test_empty_object_and_array(self) -> None:
        self.assertEqual(parse_json("{}"), {})
        self.assertEqual(parse_json("[]"), [])

    def test_bom_is_ignored(self) -> None:
        self.assertEqual(parse_json('\ufeff{"a":1}'), {"a": 1})


class FormatTests(unittest.TestCase):
    def test_pretty_print_matches_two_space_indent(self) -> None:
        value, output = check_and_format('{"b":1,"a":[true,null]}')
        self.assertEqual(value, {"b": 1, "a": [True, None]})
        self.assertEqual(
            output,
            '{\n  "b": 1,\n  "a": [\n    true,\n    null\n  ]\n}',
        )

    def test_minify(self) -> None:
        _value, output = check_and_format('{"b": 1, "a": [true, null]}', minify=True)
        self.assertEqual(output, '{"b":1,"a":[true,null]}')

    def test_sort_keys(self) -> None:
        _value, output = check_and_format('{"b":1,"a":{"d":2,"c":3}}', sort_keys=True)
        self.assertEqual(
            output,
            '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}',
        )

    def test_format_json_helper(self) -> None:
        self.assertEqual(format_json({"a": 1}, minify=True), '{"a":1}')


class CommonMistakeTests(unittest.TestCase):
    def _issue(self, text: str) -> JsonIssue:
        with self.assertRaises(JsonIssue) as caught:
            parse_json(text)
        return caught.exception

    def test_empty_input(self) -> None:
        issue = self._issue("  \n")
        self.assertEqual(issue.line, 1)
        self.assertEqual(issue.column, 1)
        self.assertIn("empty", issue.message.lower())

    def test_trailing_comma_in_object(self) -> None:
        issue = self._issue('{\n  "b": 1,\n}')
        self.assertEqual(issue.line, 2)
        self.assertEqual(issue.column, 9)
        self.assertIn("trailing comma", issue.message.lower())
        self.assertIn("brace", issue.message.lower())

    def test_trailing_comma_in_array(self) -> None:
        issue = self._issue("[1, 2, ]")
        self.assertIn("trailing comma", issue.message.lower())
        self.assertIn("bracket", issue.message.lower())
        self.assertEqual(issue.line, 1)
        self.assertEqual(issue.column, 6)

    def test_line_comment(self) -> None:
        issue = self._issue('{\n  // note\n  "a": 1\n}')
        self.assertEqual(issue.line, 2)
        self.assertEqual(issue.column, 3)
        self.assertIn("comment", issue.message.lower())

    def test_block_comment(self) -> None:
        issue = self._issue('{"a": 1 /* x */}')
        self.assertIn("comment", issue.message.lower())
        self.assertEqual(issue.line, 1)

    def test_single_quoted_string(self) -> None:
        issue = self._issue("{'a': 1}")
        self.assertEqual(issue.line, 1)
        self.assertEqual(issue.column, 2)
        self.assertIn("single quotes", issue.message.lower())

    def test_single_quoted_value(self) -> None:
        issue = self._issue("{'a': 'b'}".replace("'a'", '"a"'))
        self.assertIn("single quotes", issue.message.lower())

    def test_unquoted_key(self) -> None:
        issue = self._issue("{name: 1}")
        self.assertEqual(issue.line, 1)
        self.assertEqual(issue.column, 2)
        self.assertIn("unquoted keys", issue.message.lower())
        self.assertIn("name", issue.message)

    def test_python_constants(self) -> None:
        issue = self._issue("[True]")
        self.assertIn("lowercase", issue.message.lower())
        issue = self._issue("[None]")
        self.assertIn("null", issue.message.lower())

    def test_nan_is_rejected(self) -> None:
        issue = self._issue("[NaN]")
        self.assertIn("NaN", issue.message)

    def test_extra_text(self) -> None:
        issue = self._issue('{"a": 1} leftover')
        self.assertIn("extra text", issue.message.lower())
        self.assertEqual(issue.line, 1)

    def test_unterminated_string(self) -> None:
        issue = self._issue('{"a": "hello}')
        self.assertIn("closing double quote", issue.message.lower())

    def test_missing_colon(self) -> None:
        issue = self._issue('{"a" 1}')
        self.assertIn("colon", issue.message.lower())

    def test_leading_zero(self) -> None:
        issue = self._issue("[01]")
        self.assertIn("leading zero", issue.message.lower())

    def test_error_includes_line_column_and_caret(self) -> None:
        issue = self._issue('{\n  "b": 1,\n}')
        rendered = issue.format()
        self.assertIn("line 2, column 9", rendered)
        self.assertIn("^", rendered)
        self.assertIn('"b": 1,', rendered)

    def test_valid_json_matches_stdlib(self) -> None:
        samples = [
            '{"b":1,"a":[true,null]}',
            "[]",
            "{}",
            '"x"',
            "0",
            "-0.2e-3",
            '[{"k": [1, 2, {"z": false}]}]',
        ]
        for sample in samples:
            self.assertEqual(parse_json(sample), json.loads(sample))

    def test_large_integer_stays_exact(self) -> None:
        text = "9007199254740993"
        self.assertEqual(parse_json(text), 9007199254740993)
        self.assertEqual(format_json(parse_json(text), minify=True), text)


class DeepNestingTests(unittest.TestCase):
    def _nested_array(self, depth: int) -> str:
        return "[" * depth + "0" + "]" * depth

    def _nested_object(self, depth: int) -> str:
        return '{"k":' * depth + "0" + "}" * depth

    def test_deep_arrays_parse_and_format(self) -> None:
        text = self._nested_array(500)
        value = parse_json(text)
        self.assertEqual(format_json(value, minify=True), text)
        pretty = format_json(value)
        self.assertEqual(format_json(parse_json(pretty), minify=True), text)
        self.assertEqual(format_json(value, minify=True, sort_keys=True), text)

    def test_deep_objects_parse_and_format(self) -> None:
        text = self._nested_object(500)
        value = parse_json(text)
        self.assertEqual(format_json(value, minify=True), text)
        pretty = format_json(value)
        self.assertEqual(format_json(parse_json(pretty), minify=True), text)
        self.assertEqual(format_json(value, minify=True, sort_keys=True), text)

    def test_too_deep_raises(self) -> None:
        from utilityhelm_json.checker import JsonTooDeep, MAX_DEPTH

        with self.assertRaises(JsonTooDeep):
            parse_json(self._nested_array(MAX_DEPTH + 1))


if __name__ == "__main__":
    unittest.main()
