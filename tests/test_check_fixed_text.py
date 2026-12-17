# SPDX-License-Identifier: Apache-2.0
"""Tests of the fixed text check."""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import check_fixed_text  # noqa: E402


def findings(source: str) -> list[tuple[int, str]]:
    return check_fixed_text.find_fixed_text(source)


class FindFixedTextTest(unittest.TestCase):
    def test_text_from_props_is_fine(self) -> None:
        script = '<script setup lang="ts">\nconst a = "Hello"\n</script>\n\n'
        source = script + "<template>\n  <p>{{ label }}</p>\n</template>\n"
        self.assertEqual(findings(source), [])

    def test_visible_text_is_reported_with_its_line(self) -> None:
        source = "<template>\n  <div>\n    <span>Close</span>\n  </div>\n</template>\n"
        self.assertEqual(findings(source), [(3, "visible text: Close")])

    def test_static_attribute_is_reported(self) -> None:
        source = '<template>\n  <button aria-label="Close" />\n</template>\n'
        self.assertEqual(findings(source), [(2, 'static attribute: aria-label="Close"')])

    def test_bound_variable_is_fine(self) -> None:
        source = '<template>\n  <button :aria-label="label" />\n</template>\n'
        self.assertEqual(findings(source), [])

    def test_string_literal_in_a_bound_attribute_is_reported(self) -> None:
        source = "<template>\n  <button :aria-label=\"open ? 'Close' : 'Open'\" />\n</template>\n"
        result = findings(source)
        self.assertEqual([line for line, _ in result], [2, 2])
        self.assertIn("Close", result[0][1])

    def test_string_literal_in_an_interpolation_is_reported(self) -> None:
        source = '<template>\n  <span>{{ copied ? "Copied" : "" }}</span>\n</template>\n'
        self.assertEqual(findings(source), [(2, "string literal in an interpolation: Copied")])

    def test_default_text_in_with_defaults_is_reported(self) -> None:
        source = (
            '<script setup lang="ts">\n'
            "const props = withDefaults(defineProps<{ title?: string }>(), {\n"
            '  title: "Command Palette",\n'
            '  size: "default",\n'
            "})\n"
            "</script>\n"
        )
        self.assertEqual(findings(source), [(3, "default text of title: Command Palette")])

    def test_template_with_attributes_is_read(self) -> None:
        source = '<template lang="html">\n  <p>Hello</p>\n</template>\n'
        self.assertEqual(findings(source), [(2, "visible text: Hello")])

    def test_nested_template_does_not_end_the_outer_one(self) -> None:
        source = (
            '<template>\n  <div>\n    <template v-if="a">\n      <p>Hello</p>\n'
            "    </template>\n  </div>\n</template>\n"
        )
        self.assertEqual(findings(source), [(4, "visible text: Hello")])

    def test_comparison_operators_in_directives_are_fine(self) -> None:
        source = (
            '<template>\n  <p v-if="a > b && c < d">{{ a }}</p>\n'
            '  <p :class="{ x: count >= 2 }" />\n</template>\n'
        )
        self.assertEqual(findings(source), [])

    def test_less_than_in_an_interpolation_is_fine(self) -> None:
        source = "<template>\n  <p>{{ a < b ? x : y }}</p>\n</template>\n"
        self.assertEqual(findings(source), [])

    def test_comment_and_symbols_are_fine(self) -> None:
        source = (
            "<template>\n  <!-- Close -->\n  <p>{{ a }} / {{ b }}</p>\n  <p>42</p>\n</template>\n"
        )
        self.assertEqual(findings(source), [])

    def test_class_literals_are_fine(self) -> None:
        source = (
            '<template>\n  <p :class="cn(\'flex gap-2\', extra)" class="flex" />\n</template>\n'
        )
        self.assertEqual(findings(source), [])

    def test_file_without_template(self) -> None:
        self.assertEqual(findings("<script></script>"), [])

    def test_v_text_with_a_literal_is_reported(self) -> None:
        source = "<template>\n  <span v-text=\"'Close'\" />\n</template>\n"
        self.assertEqual(findings(source), [(2, "string literal in v-text: Close")])

    def test_v_text_with_a_variable_is_fine(self) -> None:
        source = '<template>\n  <span v-text="label" />\n</template>\n'
        self.assertEqual(findings(source), [])

    def test_constant_shown_in_an_interpolation_is_reported(self) -> None:
        source = (
            '<script setup lang="ts">\nconst title = "Close"\n</script>\n\n'
            "<template>\n  <p>{{ title }}</p>\n</template>\n"
        )
        self.assertEqual(findings(source), [(2, "constant shown in the template: title = Close")])

    def test_constant_shown_in_a_text_attribute_is_reported(self) -> None:
        source = (
            "<script setup>\nconst name = 'Close'\n</script>\n\n"
            '<template>\n  <button :aria-label="name" />\n</template>\n'
        )
        self.assertEqual(len(findings(source)), 1)

    def test_constant_that_the_template_does_not_show_is_fine(self) -> None:
        source = (
            '<script setup>\nconst variant = "ghost"\n</script>\n\n'
            '<template>\n  <UiButton :variant="variant" />\n</template>\n'
        )
        self.assertEqual(findings(source), [])

    def test_constant_without_letters_is_fine(self) -> None:
        script = '<script setup>\nconst sep = "/"\n</script>\n\n'
        source = script + "<template>\n  <p>{{ sep }}</p>\n</template>\n"
        self.assertEqual(findings(source), [])


class MainTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.own = self.root / "own"
        self.upstream = self.root / "ui"
        self.own.mkdir()
        self.upstream.mkdir()
        self.known = self.root / "known.json"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def write_known(self, data: dict[str, dict[str, str]]) -> None:
        self.known.write_text(json.dumps(data), encoding="utf-8")

    def run_main(self, *extra: str) -> int:
        return check_fixed_text.main(["check_fixed_text.py", str(self.own), *extra])

    def run_upstream(self) -> int:
        return self.run_main("--upstream", str(self.upstream), "--known", str(self.known))

    def test_clean_directory(self) -> None:
        (self.own / "A.vue").write_text("<template><p>{{ a }}</p></template>", encoding="utf-8")
        self.assertEqual(self.run_main(), 0)

    def test_directory_with_text(self) -> None:
        (self.own / "A.vue").write_text("<template><p>Hello</p></template>", encoding="utf-8")
        self.assertEqual(self.run_main(), 1)

    def test_no_file_read_fails(self) -> None:
        self.assertEqual(self.run_main(), 1)

    def test_wrong_usage(self) -> None:
        self.assertEqual(check_fixed_text.main(["check_fixed_text.py"]), 2)
        self.assertEqual(check_fixed_text.main(["check_fixed_text.py", "/does/not/exist"]), 2)
        self.assertEqual(self.run_main("--upstream", str(self.upstream)), 2)

    def prepare_upstream(self) -> None:
        (self.own / "A.vue").write_text("<template><p>{{ a }}</p></template>", encoding="utf-8")
        (self.upstream / "x").mkdir()
        (self.upstream / "x" / "X.vue").write_text("<template>\n<p>Close</p>\n</template>\n")

    def test_upstream_text_without_an_entry_fails(self) -> None:
        self.prepare_upstream()
        self.write_known({"wrapped": {}, "gaps": {}})
        self.assertEqual(self.run_upstream(), 1)

    def test_upstream_text_with_a_gap_passes(self) -> None:
        self.prepare_upstream()
        self.write_known({"gaps": {"x/X.vue": "No prop changes it."}})
        self.assertEqual(self.run_upstream(), 0)

    def test_gap_without_a_reason_fails(self) -> None:
        self.prepare_upstream()
        self.write_known({"gaps": {"x/X.vue": " "}})
        self.assertEqual(self.run_upstream(), 1)

    def test_wrapped_needs_the_wrapper_file(self) -> None:
        self.prepare_upstream()
        self.write_known({"wrapped": {"x/X.vue": "CustomX"}})
        self.assertEqual(self.run_upstream(), 1)
        (self.own / "CustomX.vue").write_text("<template><p>{{ a }}</p></template>")
        self.assertEqual(self.run_upstream(), 0)

    def test_stale_entry_fails(self) -> None:
        self.prepare_upstream()
        (self.upstream / "x" / "X.vue").write_text("<template><p>{{ a }}</p></template>")
        self.write_known({"gaps": {"x/X.vue": "No prop changes it."}})
        self.assertEqual(self.run_upstream(), 1)

    def test_no_upstream_file_read_fails(self) -> None:
        (self.own / "A.vue").write_text("<template><p>{{ a }}</p></template>", encoding="utf-8")
        self.write_known({})
        self.assertEqual(self.run_upstream(), 1)


if __name__ == "__main__":
    unittest.main()
