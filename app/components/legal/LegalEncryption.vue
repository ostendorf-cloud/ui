<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
// The encryption of the connection. The German text is the binding one.
const props = defineProps<{
  locale: string
  /** The setting privacy_cloudflare of the deployment. */
  cloudflare?: string
}>()

const proxied = computed(() => (props.cloudflare ? [props.cloudflare] : []))
</script>

<template>
  <div v-if="locale.startsWith('de')" lang="de-DE" class="flex flex-col gap-8">
    <section id="tls" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">SSL- bzw. TLS-Verschlüsselung</h2>
      <p>
        Diese Seite nutzt aus Sicherheitsgründen und zum Schutz der Übertragung, etwa der Anfragen
        Ihres Browsers an uns, eine SSL- bzw. TLS-Verschlüsselung. Eine verschlüsselte Verbindung
        erkennen Sie daran, dass die Adresszeile des Browsers von „http://“ auf „https://“ wechselt
        und an dem Schloss-Symbol in Ihrer Browserzeile.
      </p>
      <p>
        <!-- legal-change: tls-in-transit -->
        Wenn die SSL- bzw. TLS-Verschlüsselung aktiviert ist, können die Daten, die Sie an uns
        übermitteln, während der verschlüsselten Übertragung nicht von Dritten mitgelesen werden.
      </p>
      <!-- legal-change: tls-cloudflare -->
      <p v-for="value in proxied" :key="value" :data-ss-any="value">
        Die verschlüsselte Verbindung Ihres Browsers endet bei Cloudflare (siehe „Auslieferung über
        Cloudflare“). Von dort werden die Daten erneut verschlüsselt an unseren Server übertragen.
        <!-- legal-change: tls-private-network -->
        Für Adressen, die nur über ein privates Netz erreichbar sind, gilt dieser Absatz nicht.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="tls" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">SSL or TLS encryption</h2>
      <p>
        For security reasons and to protect the transmission, such as the requests your browser
        sends to us, this site uses SSL or TLS encryption. You can recognize an encrypted connection
        by the fact that the browser's address bar changes from "http://" to "https://" and by the
        lock symbol in your browser bar.
      </p>
      <p>
        <!-- legal-change: tls-in-transit -->
        When SSL or TLS encryption is activated, the data you transmit to us cannot be read by third
        parties during the encrypted transmission.
      </p>
      <!-- legal-change: tls-cloudflare -->
      <p v-for="value in proxied" :key="value" :data-ss-any="value">
        The encrypted connection of your browser ends at Cloudflare (see "Delivery through
        Cloudflare"). From there the data is encrypted again and transmitted to our server.
        <!-- legal-change: tls-private-network -->
        This paragraph does not apply to addresses that can be reached only over a private network.
      </p>
    </section>
  </div>
</template>
