import io
import os
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from utilityhelm_json.cli import main


class CliTests(unittest.TestCase):
    def test_pretty_prints_file(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "data.json"
            path.write_text('{"b":1,"a":[true,null]}', encoding="utf-8")
            stdout = io.StringIO()
            with redirect_stdout(stdout):
                code = main([str(path)])
            self.assertEqual(code, 0)
            self.assertEqual(
                stdout.getvalue(),
                '{\n  "b": 1,\n  "a": [\n    true,\n    null\n  ]\n}\n',
            )

    def test_minifies_stdin(self) -> None:
        stdin = io.StringIO('{"b":1,"a":[true,null]}')
        stdout = io.StringIO()
        with patch("sys.stdin", stdin), redirect_stdout(stdout):
            code = main(["--minify"])
        self.assertEqual(code, 0)
        self.assertEqual(stdout.getvalue(), '{"b":1,"a":[true,null]}\n')

    def test_check_is_silent_on_success(self) -> None:
        stdin = io.StringIO('{"ok": true}')
        stdout = io.StringIO()
        stderr = io.StringIO()
        with patch("sys.stdin", stdin), redirect_stdout(stdout), redirect_stderr(stderr):
            code = main(["--check", "-"])
        self.assertEqual(code, 0)
        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_invalid_json_explains_trailing_comma(self) -> None:
        stdin = io.StringIO('{"b":1,}')
        stderr = io.StringIO()
        with patch("sys.stdin", stdin), redirect_stderr(stderr):
            code = main([])
        self.assertEqual(code, 1)
        err = stderr.getvalue()
        self.assertIn("trailing comma", err.lower())
        self.assertIn("line 1, column 7", err)

    def test_missing_file(self) -> None:
        stderr = io.StringIO()
        missing = os.path.join(tempfile.gettempdir(), "utilityhelm-json-missing.json")
        if os.path.exists(missing):
            os.remove(missing)
        with redirect_stderr(stderr):
            code = main([missing])
        self.assertEqual(code, 2)
        self.assertIn("No file named", stderr.getvalue())

    def _run(self, argv, text):
        stdin = io.StringIO(text)
        stdout = io.StringIO()
        stderr = io.StringIO()
        with patch("sys.stdin", stdin), redirect_stdout(stdout), redirect_stderr(stderr):
            code = main(argv)
        return code, stdout.getvalue(), stderr.getvalue()

    def test_deep_arrays_all_modes(self) -> None:
        text = "[" * 500 + "0" + "]" * 500
        for argv in ([], ["--minify"], ["--sort"], ["--check"]):
            code, out, err = self._run(argv, text)
            self.assertEqual(code, 0, argv)
            self.assertEqual(err, "")
            self.assertNotIn("Traceback", err)
            if argv == ["--check"]:
                self.assertEqual(out, "")
            elif argv == ["--minify"]:
                self.assertEqual(out, text + "\n")
            else:
                self.assertTrue(out.endswith("\n"))
                self.assertEqual(out.replace("\n", "").replace(" ", ""), text)

    def test_deep_objects_all_modes(self) -> None:
        text = '{"k":' * 500 + "0" + "}" * 500
        for argv in ([], ["--minify"], ["--sort"], ["--check"]):
            code, out, err = self._run(argv, text)
            self.assertEqual(code, 0, argv)
            self.assertEqual(err, "")
            self.assertNotIn("Traceback", err)
            if argv == ["--check"]:
                self.assertEqual(out, "")
            elif argv == ["--minify"]:
                self.assertEqual(out, text + "\n")
            else:
                self.assertTrue(out.endswith("\n"))
                compact = out.replace("\n", "").replace(" ", "")
                self.assertEqual(compact, text)

    def test_too_deep_exits_2_without_traceback(self) -> None:
        from utilityhelm_json.checker import MAX_DEPTH

        text = "[" * (MAX_DEPTH + 1) + "0" + "]" * (MAX_DEPTH + 1)
        code, out, err = self._run(["--check"], text)
        self.assertEqual(code, 2)
        self.assertEqual(out, "")
        self.assertEqual(err, "JSON is too deeply nested.\n")
        self.assertNotIn("Traceback", err)

    def test_sort_keys_from_file(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "data.json"
            path.write_text('{"b":1,"a":2}', encoding="utf-8")
            stdout = io.StringIO()
            with redirect_stdout(stdout):
                code = main(["--sort", str(path)])
            self.assertEqual(code, 0)
            self.assertTrue(stdout.getvalue().index('"a"') < stdout.getvalue().index('"b"'))


if __name__ == "__main__":
    unittest.main()
