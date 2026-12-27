<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
// The copies of the database and of files at Hetzner. The German text is the binding one.
const props = defineProps<{
  locale: string
  /** The setting privacy_hetzner_database_backup_days of the deployment. */
  databaseBackupDays?: string
  /** The setting privacy_hetzner_file_backup_days: copies that expire after a deletion. */
  fileBackupDays?: string
  /** The setting privacy_hetzner_file_lock_days: locked copies that stay until someone deletes them. */
  fileLockDays?: string
  /** What the files are, in the active language. Without it no text on files shows. */
  files?: string
}>()

const databaseDays = computed(() => props.databaseBackupDays ?? '')
const backupDays = computed(() => (props.files && props.fileBackupDays) || '')
const lockDays = computed(() => (props.files && props.fileLockDays) || '')

const database = computed(() => (databaseDays.value ? [databaseDays.value] : []))
const backup = computed(() => (backupDays.value ? [backupDays.value] : []))
const locked = computed(() => (lockDays.value ? [lockDays.value] : []))
// All values in one attribute keep the block while one is set. Do not filter out the empty ones:
// the attribute in the browser has to equal the one that static-server leaves in the page.
const any = computed(() =>
  databaseDays.value || backupDays.value || lockDays.value
    ? [`${databaseDays.value} ${backupDays.value} ${lockDays.value}`]
    : [],
)
</script>

<template>
  <div v-for="value in any" :key="value" :data-ss-any="value">
    <div v-if="locale.startsWith('de')" lang="de-DE" class="flex flex-col gap-8">
      <!-- legal-change: copies-at-hetzner -->
      <section id="copies-at-hetzner" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Kopien bei Hetzner</h2>
        <p>
          Damit wir Daten nach einem Ausfall oder einem Fehler wiederherstellen können, speichern
          wir Kopien im Objektspeicher der Hetzner Online GmbH in Deutschland. Hetzner speichert
          diese Kopien als Auftragsverarbeiter für uns. Sie liegen also nicht auf unserer eigenen
          Hardware, und was diese Datenschutzerklärung zum Hosting sagt, gilt für sie nicht.
        </p>
        <p v-for="days in database" :key="days" :data-ss-any="days">
          Die Sicherungen der Datenbank enthalten die gesamte Datenbank. Was wir in der Datenbank
          ändern oder löschen, kann in den Sicherungen noch bis zu {{ days }} Tage gespeichert sein.
          Danach werden auch diese Sicherungen gelöscht.
        </p>
        <p v-for="days in backup" :key="days" :data-ss-any="days">
          Von diesen Dateien speichern wir Kopien: {{ files }}. Wenn eine Datei bei uns ersetzt oder
          gelöscht wird, kann ihre Kopie noch bis zu {{ days }} Tage gespeichert sein. Danach wird
          auch die Kopie gelöscht.
        </p>
        <p v-for="days in locked" :key="days" :data-ss-any="days">
          Von diesen Dateien speichern wir gesperrte Kopien: {{ files }}. Jede Kopie ist ab dem
          Kopieren für {{ days }} Tage gesperrt. Wenn eine Datei bei uns gelöscht wird, bleibt ihre
          Kopie bestehen, auch über das Ende der Sperre hinaus, bis wir sie löschen.
        </p>
        <p>
          Dies erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein berechtigtes
          Interesse daran, verlorene oder beschädigte Daten wiederherstellen zu können.
        </p>
      </section>
    </div>
    <div v-else lang="en-US" class="flex flex-col gap-8">
      <!-- legal-change: copies-at-hetzner -->
      <section id="copies-at-hetzner" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Copies at Hetzner</h2>
        <p>
          So that we can restore data after an outage or an error, we store copies in the object
          storage of Hetzner Online GmbH in Germany. Hetzner stores these copies for us as a
          processor. They are therefore not on our own hardware, and what this privacy policy says
          about hosting does not apply to them.
        </p>
        <p v-for="days in database" :key="days" :data-ss-any="days">
          The backups of the database contain the whole database. What we change or delete in the
          database can remain stored in the backups for up to {{ days }} days. After that, these
          backups are deleted as well.
        </p>
        <p v-for="days in backup" :key="days" :data-ss-any="days">
          We store copies of these files: {{ files }}. If a file is replaced or deleted on our side,
          its copy can remain stored for up to {{ days }} days. After that, the copy is deleted as
          well.
        </p>
        <p v-for="days in locked" :key="days" :data-ss-any="days">
          We store locked copies of these files: {{ files }}. Each copy is locked for
          {{ days }} days from the time of copying. If a file is deleted on our side, its copy
          remains, also beyond the end of the lock, until we delete it.
        </p>
        <p>
          This is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in
          being able to restore lost or damaged data.
        </p>
      </section>
    </div>
  </div>
</template>
