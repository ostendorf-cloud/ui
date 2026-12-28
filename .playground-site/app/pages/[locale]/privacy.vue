<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import {
  cloudflarePlaceholder,
  hetznerDatabaseBackupDaysPlaceholder,
  hetznerFileBackupDaysPlaceholder,
  hetznerFileLockDaysPlaceholder,
  hetznerHostingPlaceholder,
  hetznerMailPlaceholder,
  operatorPlaceholders,
  selfHostingPlaceholder,
} from '#ui/operator'

const { locale, t } = useSite()
</script>

<template>
  <CustomLegalPage
    :title="t.privacy"
    :locale="locale"
    :operator="operatorPlaceholders"
    :missing-label="t.missing"
    german-to="/de-DE/privacy"
  >
    <LegalHosting
      :locale="locale"
      :self-hosting="selfHostingPlaceholder"
      :hetzner-hosting="hetznerHostingPlaceholder"
    />
    <LegalCloudflare :locale="locale" :cloudflare="cloudflarePlaceholder" />
    <LegalCopies
      :locale="locale"
      :database-backup-days="hetznerDatabaseBackupDaysPlaceholder"
      :file-backup-days="hetznerFileBackupDaysPlaceholder"
      :file-lock-days="hetznerFileLockDaysPlaceholder"
      :files="t.files"
    />
    <section id="model" class="space-y-3">
      <h2 class="text-xl font-semibold">
        {{ locale === 'de-DE' ? 'Sprachmodell' : 'Language model' }}
      </h2>
      <div data-provider="default">
        <LegalModelProvider
          :locale="locale"
          name="https://__ss_model_provider_name__.invalid"
          country="https://__ss_model_provider_country__.invalid"
          :localized-country="
            locale === 'de-DE'
              ? 'https://__ss_model_provider_country_de_de__.invalid'
              : 'https://__ss_model_provider_country_en_us__.invalid'
          "
        />
      </div>
      <div data-provider="shared">
        <LegalModelProvider
          :locale="locale"
          shared-model
          name="https://__ss_model_provider_name__.invalid"
          country="https://__ss_model_provider_country__.invalid"
          :localized-country="
            locale === 'de-DE'
              ? 'https://__ss_model_provider_country_de_de__.invalid'
              : 'https://__ss_model_provider_country_en_us__.invalid'
          "
        />
      </div>
    </section>
    <LegalController :locale="locale" :operator="operatorPlaceholders" />
    <LegalRights :locale="locale" />
    <LegalEncryption :locale="locale" :cloudflare="cloudflarePlaceholder" />
    <LegalLocalStorage :locale="locale" />
    <LegalServerLogs
      :locale="locale"
      :self-hosting="selfHostingPlaceholder"
      :hetzner-hosting="hetznerHostingPlaceholder"
    />
    <LegalContact :locale="locale" :hetzner-mail="hetznerMailPlaceholder" />
  </CustomLegalPage>
</template>
