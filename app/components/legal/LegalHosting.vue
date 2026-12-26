<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
import { useHosting } from '#ui/hosting'

// Hosting on own hardware or on a rented server. The German text is the binding one.
const props = defineProps<{
  locale: string
  /** The setting privacy_self_hosting of the deployment. */
  selfHosting: string
  /** The setting privacy_hetzner_hosting of the deployment. It wins when both are set. */
  hetznerHosting?: string
}>()

const { rented, own, either } = useHosting(props)
</script>

<template>
  <div v-for="value in either" :key="value" :data-ss-any="value">
    <div v-if="locale.startsWith('de')" lang="de-DE" class="flex flex-col gap-8">
      <div v-for="item in rented" :key="item" :data-ss-any="item">
        <!-- legal-change: hosting-rented -->
        <section id="hosting-rented" class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">Hosting auf einem gemieteten Server</h2>
          <p>
            Wir betreiben diese Website selbst auf einem Server, den wir bei der Hetzner Online GmbH
            mieten. Der Server steht in Deutschland oder Finnland. Die beim Besuch der Website
            anfallenden Daten (siehe „Server-Log-Dateien“) werden auf diesem Server verarbeitet.
          </p>
          <p>
            Der Betrieb erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
            berechtigtes Interesse an einer möglichst zuverlässigen und datensparsamen Darstellung
            unserer Website.
          </p>
        </section>
      </div>
      <div v-for="item in own" :key="item" :data-ss-any="item" class="not-first:hidden">
        <section id="hosting" class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">Hosting auf eigener Hardware</h2>
          <p>
            Wir hosten die Inhalte unserer Website selbst. Die Website wird auf eigener Hardware in
            Deutschland betrieben. Einen Hosting-Anbieter und einen Auftragsverarbeiter für das
            Hosting gibt es nicht; die beim Besuch der Website anfallenden Daten (siehe
            „Server-Log-Dateien“) werden auf dieser Hardware verarbeitet.
          </p>
          <p>
            Der Betrieb erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
            berechtigtes Interesse an einer möglichst zuverlässigen und datensparsamen Darstellung
            unserer Website.
          </p>
        </section>
      </div>
    </div>
    <div v-else lang="en-US" class="flex flex-col gap-8">
      <div v-for="item in rented" :key="item" :data-ss-any="item">
        <!-- legal-change: hosting-rented -->
        <section id="hosting-rented" class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">Hosting on a rented server</h2>
          <p>
            We operate this website ourselves on a server that we rent from Hetzner Online GmbH. The
            server is located in Germany or Finland. The data generated when the website is visited
            (see "Server log files") is processed on this server.
          </p>
          <p>
            This is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in
            presenting our website as reliably and economically, in terms of data, as possible.
          </p>
        </section>
      </div>
      <div v-for="item in own" :key="item" :data-ss-any="item" class="not-first:hidden">
        <section id="hosting" class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">Hosting on our own hardware</h2>
          <p>
            We host the content of our website ourselves. The website is operated on our own
            hardware in Germany. There is no hosting provider and no processor for hosting; the data
            generated when the website is visited (see "Server log files") is processed on this
            hardware.
          </p>
          <p>
            This is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in
            presenting our website as reliably and economically, in terms of data, as possible.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
