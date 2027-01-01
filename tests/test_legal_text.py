# SPDX-License-Identifier: Apache-2.0
"""Section components have the same sections and legal-change ids in German and English.
The owner confirms each id."""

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
    def test_mobile_privacy(self):
        text = (ROOT / "app/legal/text.ts").read_text().split("export const mobilePrivacy = ")[1]
        german, english = text.split("'en-US':")
        self.assertIn("'de-DE':", german)
        for part in (german, english):
            rows = re.findall(r"// legal-change: ([a-z-]+)\s+(\w+):\s*'([^']+)'", part)
            self.assertEqual(len(rows), 4)
            self.assertEqual(
                {key for _, key, _ in rows}, {"distribution", "push", "unlock", "cache"}
            )
            self.assertEqual(len(re.findall(r"legal-change:", part)), len(rows))
            for change, key, paragraph in rows:
                self.assertEqual(change, "mobile-" + key)
                self.assertTrue(paragraph.strip())

    def test_the_components_exist(self):
        self.assertEqual(len(FILES), 11)

    def test_both_languages_have_the_same_sections_and_changes(self):
        for path in FILES:
            if path.name == "LegalModelProvider.vue":
                continue
            with self.subTest(file=path.name):
                german, english = parts(path.read_text(encoding="utf-8"))
                self.assertTrue(SECTION.findall(german))
                self.assertEqual(SECTION.findall(german), SECTION.findall(english))
                self.assertEqual(sorted(CHANGE.findall(german)), sorted(CHANGE.findall(english)))

    def test_model_provider_paragraph(self) -> None:
        path = ROOT / "app/components/legal/LegalModelProvider.vue"
        source = path.read_text(encoding="utf-8")
        script = source.split("</script>")[0]
        labels = re.findall(r"// legal-change: (.+)", script)
        self.assertEqual(labels, ["shared-model-provider", "shared-model-provider"])
        text = " ".join(source.split())
        self.assertEqual(
            re.findall(
                r"// legal-change: shared-model-provider provider: props\.sharedModel "
                r"\? '([^']+)' : '([^']+)', country: '([^']+)'",
                " ".join(script.split()),
            ),
            [
                (
                    "Anbieter des gemeinsamen Modells:",
                    "Anbieter des Modells und damit Empfänger dieser Daten:",
                    "Land:",
                ),
                (
                    "Shared model provider:",
                    "The provider of the model, and with that the recipient of this data:",
                    "Country:",
                ),
            ],
        )
        text = text.replace(" >", ">")
        self.assertEqual(text.count(":data-ss-any"), 3)
        self.assertIn(
            '<p v-for="value in names" :key="value" :data-ss-any="value" data-model-provider>'
            " {{ words.provider }} {{ value }}.",
            text,
        )
        for item, source in [("item", "countries"), ("local", "localizedCountries")]:
            with self.subTest(source=source):
                self.assertIn(
                    f'<span v-for="{item} in {source}" :key="{item}" :data-ss-any="{item}"'
                    ">{{ ' ' }}{{ words.country }} {{ " + item + " }}.</span",
                    text,
                )

    def test_deployment_changes_are_marked_in_both_languages(self) -> None:
        expected = {
            "LegalHosting": ["hosting-rented"],
            "LegalServerLogs": ["logs-rented"],
            "LegalCloudflare": [
                "cloudflare-proxy",
                "cloudflare-contract",
                "cloudflare-private-network",
            ],
            "LegalCopies": ["copies-at-hetzner"],
            "LegalEncryption": ["tls-in-transit", "tls-cloudflare", "tls-private-network"],
            "LegalContact": ["contact-recipients", "mail-rented-server"],
            "LegalDisputeResolution": ["consumer-dispute-resolution"],
            "LegalController": ["recipients-named"],
        }
        for component, changes in expected.items():
            with self.subTest(component=component):
                path = ROOT / "app/components/legal" / f"{component}.vue"
                for part in parts(path.read_text(encoding="utf-8")):
                    self.assertEqual(CHANGE.findall(part), changes)

    def test_cloudflare_names_provider_contract_and_transfer_basis(self) -> None:
        path = ROOT / "app/components/legal/LegalCloudflare.vue"
        german, english = parts(path.read_text(encoding="utf-8"))
        expected = [
            (
                german,
                "Dabei können Daten in die USA gelangen.",
                "Anbieter ist die Cloudflare, Inc., 101 Townsend Street, San Francisco, "
                "CA 94107, USA. Mit Cloudflare besteht ein Vertrag über Auftragsverarbeitung. "
                "Cloudflare ist nach dem EU-US Data Privacy Framework zertifiziert. "
                "Ergänzend gelten die Standardvertragsklauseln der EU-Kommission.",
            ),
            (
                english,
                "Data can reach the USA in the process.",
                "The provider is Cloudflare, Inc., 101 Townsend Street, San Francisco, "
                "CA 94107, USA. A data processing agreement is in place with Cloudflare. "
                "Cloudflare is certified under the EU-US Data Privacy Framework. "
                "In addition, the standard contractual clauses of the European Commission apply.",
            ),
        ]
        for part, before, text in expected:
            with self.subTest(text=before):
                self.assertIn(
                    f"{before} </p> <!-- legal-change: cloudflare-contract --> <p> {text} </p>",
                    " ".join(part.split()),
                )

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
