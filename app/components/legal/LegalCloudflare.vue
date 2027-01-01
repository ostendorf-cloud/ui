<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
// Delivery through Cloudflare. The German text is the binding one.
const props = defineProps<{
  locale: string
  /** The setting privacy_cloudflare of the deployment. Empty leaves the block out. */
  cloudflare: string
}>()

// One item when the setting is on. static-server removes the element when the variable is empty.
const enabled = computed(() => (props.cloudflare ? [props.cloudflare] : []))
</script>

<template>
  <div v-for="value in enabled" :key="value" :data-ss-any="value">
    <div v-if="locale.startsWith('de')" lang="de-DE" class="flex flex-col gap-8">
      <!-- legal-change: cloudflare-proxy -->
      <section id="cloudflare" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Auslieferung über Cloudflare</h2>
        <p>
          Die Anfragen an diese Website laufen über den Proxy des Anbieters Cloudflare. Dabei erhält
          Cloudflare Ihre IP-Adresse, die Adresse der aufgerufenen Seite und Angaben zu Ihrem
          Browser.
        </p>
        <p>
          Cloudflare verarbeitet diese Daten, um die Website auszuliefern und vor Angriffen zu
          schützen. Dabei können Daten in die USA gelangen.
        </p>
        <!-- legal-change: cloudflare-contract -->
        <p>
          Anbieter ist die Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Mit
          Cloudflare besteht ein Vertrag über Auftragsverarbeitung. Cloudflare ist nach dem EU-US
          Data Privacy Framework zertifiziert. Ergänzend gelten die Standardvertragsklauseln der
          EU-Kommission.
        </p>
        <p>
          Dies erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein berechtigtes
          Interesse an der zuverlässigen Auslieferung und am Schutz unserer Website.
        </p>
        <!-- legal-change: cloudflare-private-network -->
        <p>
          Dieser Abschnitt gilt nicht für Adressen, die nur über ein privates Netz erreichbar sind.
        </p>
      </section>
    </div>
    <div v-else lang="en-US" class="flex flex-col gap-8">
      <!-- legal-change: cloudflare-proxy -->
      <section id="cloudflare" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Delivery through Cloudflare</h2>
        <p>
          Requests to this website pass through the proxy of the provider Cloudflare. Cloudflare
          thereby receives your IP address, the address of the page you open and details of your
          browser.
        </p>
        <p>
          Cloudflare processes this data to deliver the website and to protect it against attacks.
          Data can reach the USA in the process.
        </p>
        <!-- legal-change: cloudflare-contract -->
        <p>
          The provider is Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. A
          data processing agreement is in place with Cloudflare. Cloudflare is certified under the
          EU-US Data Privacy Framework. In addition, the standard contractual clauses of the
          European Commission apply.
        </p>
        <p>
          This is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in
          the reliable delivery and the protection of our website.
        </p>
        <!-- legal-change: cloudflare-private-network -->
        <p>
          This section does not apply to addresses that can be reached only over a private network.
        </p>
      </section>
    </div>
  </div>
</template>
