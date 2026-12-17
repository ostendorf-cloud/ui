# SPDX-License-Identifier: Apache-2.0
"""Tests of the checksum manifest, on files in a temporary directory."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import ui_manifest  # noqa: E402


class PureFunctionsTest(unittest.TestCase):
    def test_render_and_parse_round_trip(self) -> None:
        entries = {"b/B.vue": "22", "a/A.vue": "11"}
        text = ui_manifest.render(entries)
        self.assertEqual(text, "11  a/A.vue\n22  b/B.vue\n")
        self.assertEqual(ui_manifest.parse(text), entries)

    def test_differences(self) -> None:
        expected = {"a": "1", "b": "2", "c": "3"}
        actual = {"a": "1", "b": "9", "d": "4"}
        problems = ui_manifest.differences(expected, actual)
        self.assertEqual(len(problems), 3)
        self.assertTrue(problems[0].startswith("b: changed"))
        self.assertTrue(problems[1].startswith("c: missing"))
        self.assertTrue(problems[2].startswith("d: not in the manifest"))

    def test_no_differences(self) -> None:
        self.assertEqual(ui_manifest.differences({"a": "1"}, {"a": "1"}), [])


class MainTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.directory = self.root / "ui"
        (self.directory / "button").mkdir(parents=True)
        (self.directory / "button" / "Button.vue").write_text("one", encoding="utf-8")
        self.manifest = self.root / "manifest"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def run_main(self, command: str) -> int:
        args = ["ui_manifest.py", command, str(self.directory), str(self.manifest)]
        return ui_manifest.main(args)

    def test_written_manifest_passes(self) -> None:
        self.assertEqual(self.run_main("write"), 0)
        self.assertEqual(self.run_main("check"), 0)

    def test_hand_edit_fails(self) -> None:
        self.run_main("write")
        (self.directory / "button" / "Button.vue").write_text("two", encoding="utf-8")
        self.assertEqual(self.run_main("check"), 1)

    def test_added_and_removed_files_fail(self) -> None:
        self.run_main("write")
        (self.directory / "New.vue").write_text("x", encoding="utf-8")
        self.assertEqual(self.run_main("check"), 1)
        (self.directory / "New.vue").unlink()
        (self.directory / "button" / "Button.vue").unlink()
        self.assertEqual(self.run_main("check"), 1)

    def test_missing_manifest_fails(self) -> None:
        self.assertEqual(self.run_main("check"), 1)

    def test_wrong_usage(self) -> None:
        self.assertEqual(ui_manifest.main(["ui_manifest.py"]), 2)
        self.assertEqual(ui_manifest.main(["ui_manifest.py", "other"]), 2)
        self.assertEqual(ui_manifest.main(["ui_manifest.py", "check", "/does/not/exist"]), 2)


if __name__ == "__main__":
    unittest.main()
