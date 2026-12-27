"""Command-line interface for the UtilityHelm JSON checker."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Optional, Sequence, TextIO

from . import __version__
from .checker import JsonIssue, JsonTooDeep, check_and_format, parse_json


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="utilityhelm-json",
        description=(
            "Check JSON from a file or stdin, then pretty-print or minify it. "
            "Invalid JSON is explained with a line and column."
        ),
    )
    parser.add_argument(
        "file",
        nargs="?",
        help="JSON file to read. Use - or omit the file to read stdin.",
    )
    parser.add_argument(
        "--minify",
        action="store_true",
        help="Write the JSON on one line with no extra spaces.",
    )
    parser.add_argument(
        "--sort",
        action="store_true",
        help="Sort object keys alphabetically, including nested objects.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate only. Print nothing on success.",
    )
    parser.add_argument(
        "--version",
        action="version",
        version="utilityhelm-json {0}".format(__version__),
    )
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(list(argv) if argv is not None else None)
    if args.file is None and sys.stdin.isatty():
        parser.print_help()
        return 2
    try:
        text = _read_input(args.file)
    except FileNotFoundError:
        print("No file named {0}.".format(args.file), file=sys.stderr)
        return 2
    except IsADirectoryError:
        print("{0} is a directory, not a JSON file.".format(args.file), file=sys.stderr)
        return 2
    except OSError as error:
        print("Could not read {0}: {1}".format(args.file, error), file=sys.stderr)
        return 2
    except UnicodeDecodeError:
        print("The input is not valid UTF-8 text.", file=sys.stderr)
        return 1

    try:
        if args.check:
            parse_json(text)
            return 0
        _value, output = check_and_format(text, minify=args.minify, sort_keys=args.sort)
    except JsonIssue as issue:
        print(issue.format(), file=sys.stderr)
        return 1
    except JsonTooDeep:
        print("JSON is too deeply nested.", file=sys.stderr)
        return 2
    except RecursionError:
        print("JSON is too deeply nested.", file=sys.stderr)
        return 2
    except Exception:
        print("Could not process the JSON input.", file=sys.stderr)
        return 2

    sys.stdout.write(output)
    if not output.endswith("\n"):
        sys.stdout.write("\n")
    return 0


def _read_input(path: Optional[str]) -> str:
    if path is None or path == "-":
        return _read_stream(sys.stdin)
    return Path(path).read_text(encoding="utf-8")


def _read_stream(stream: TextIO) -> str:
    data = stream.buffer.read() if hasattr(stream, "buffer") else stream.read().encode("utf-8")
    return data.decode("utf-8")


def run() -> None:
    sys.exit(main())
