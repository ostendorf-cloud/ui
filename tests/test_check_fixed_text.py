# SPDX-License-Identifier: Apache-2.0
"""Tests of the fixed text check."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import check_fixed_text  # noqa: E402


class FindFixedTextTest(unittest.TestCase):
    def test_text_from_props_is_fine(self) -> None:
        script = '<script setup lang="ts">\nconst a = "Hello"\n</script>\n\n'
        source = script + "<template>\n  <p>{{ label }}</p>\n</template>\n"
        self.assertEqual(check_fixed_text.find_fixed_text(source), [])

    def test_visible_text_is_reported_with_its_line(self) -> None:
        source = "<template>\n  <div>\n    <span>Close</span>\n  </div>\n</template>\n"
        self.assertEqual(check_fixed_text.find_fixed_text(source), [(3, "Close")])

    def test_static_attribute_is_reported(self) -> None:
        source = '<template>\n  <button aria-label="Close" />\n</template>\n'
        self.assertEqual(check_fixed_text.find_fixed_text(source), [(2, 'aria-label="Close"')])

    def test_bound_attribute_is_fine(self) -> None:
        source = '<template>\n  <button :aria-label="label" />\n</template>\n'
        self.assertEqual(check_fixed_text.find_fixed_text(source), [])

    def test_comment_and_symbols_are_fine(self) -> None:
        source = (
            "<template>\n  <!-- Close -->\n  <p>{{ a }} / {{ b }}</p>\n  <p>42</p>\n</template>\n"
        )
        self.assertEqual(check_fixed_text.find_fixed_text(source), [])

    def test_file_without_template(self) -> None:
        self.assertEqual(check_fixed_text.find_fixed_text("<script></script>"), [])


class MainTest(unittest.TestCase):
    def run_with(self, content: str) -> int:
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "A.vue").write_text(content, encoding="utf-8")
            return check_fixed_text.main(["check_fixed_text.py", tmp])

    def test_clean_directory(self) -> None:
        self.assertEqual(self.run_with("<template><p>{{ a }}</p></template>"), 0)

    def test_directory_with_text(self) -> None:
        self.assertEqual(self.run_with("<template><p>Hello</p></template>"), 1)

    def test_wrong_usage(self) -> None:
        self.assertEqual(check_fixed_text.main(["check_fixed_text.py"]), 2)
        self.assertEqual(check_fixed_text.main(["check_fixed_text.py", "/does/not/exist"]), 2)


if __name__ == "__main__":
    unittest.main()
