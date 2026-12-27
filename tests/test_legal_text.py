# SPDX-License-Identifier: Apache-2.0
"""The legal text is German and English. Both say the same things, so each component has the same
sections and the same legal-change ids in both. The owner confirms each id."""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = sorted((ROOT / "app" / "components" / "legal").glob("*.vue"))

CHANGE = re.compile(r"<!--\s*legal-change:\s*([a-z0-9-]+)\s*-->")
SECTION = re.compile(r'<section id="([^"]+)"')
NOTICE = "<!-- Content, all rights reserved. See NOTICE. -->"


def parts(text: str) -> tuple[str, str]:
    """The German and the English part of a component."""
    template = text[text.index("<template>") :]
    german = re.search(r"""<div v-if="locale\.startsWith\('de'\)" lang="de-DE\"""", template)
    english = re.search(r'<div v-else lang="en-US"', template)
    if not german or not english or english.start() < german.start():
        raise ValueError("no German part followed by an English part")
    return template[german.start() : english.start()], template[english.start() :]


class LegalText(unittest.TestCase):
    def test_the_components_exist(self):
        self.assertEqual(len(FILES), 9)

    def test_both_languages_have_the_same_sections_and_changes(self):
        for path in FILES:
            with self.subTest(file=path.name):
                german, english = parts(path.read_text(encoding="utf-8"))
                self.assertTrue(SECTION.findall(german))
                self.assertEqual(SECTION.findall(german), SECTION.findall(english))
                self.assertEqual(sorted(CHANGE.findall(german)), sorted(CHANGE.findall(english)))

    def test_deployment_changes_are_marked_in_both_languages(self) -> None:
        expected = {
            "LegalHosting": ["hosting-rented"],
            "LegalServerLogs": ["logs-rented"],
            "LegalCloudflare": ["cloudflare-proxy", "cloudflare-private-network"],
            "LegalCopies": ["copies-at-hetzner"],
            "LegalEncryption": ["tls-in-transit", "tls-cloudflare", "tls-private-network"],
            "LegalContact": ["contact-recipients", "mail-rented-server"],
            "LegalController": ["recipients-named"],
        }
        for component, changes in expected.items():
            with self.subTest(component=component):
                path = ROOT / "app/components/legal" / f"{component}.vue"
                for part in parts(path.read_text(encoding="utf-8")):
                    self.assertEqual(CHANGE.findall(part), changes)

    def test_the_changed_storage_key_is_marked(self):
        text = (ROOT / "app/components/legal/LegalLocalStorage.vue").read_text(encoding="utf-8")
        for part in parts(text):
            self.assertEqual(CHANGE.findall(part), ["local-storage-key"])
            self.assertIn("ui-locale", part)

    def test_every_file_of_the_content_names_its_terms(self):
        for path in FILES:
            with self.subTest(file=path.name):
                self.assertEqual(path.read_text(encoding="utf-8").splitlines()[0], NOTICE)
        first = (ROOT / "app/legal/text.ts").read_text(encoding="utf-8").splitlines()[0]
        self.assertEqual(first, "// Content, all rights reserved. See NOTICE.")


if __name__ == "__main__":
    unittest.main()
