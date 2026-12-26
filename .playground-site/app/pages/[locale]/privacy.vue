<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { operatorPlaceholders, selfHostingPlaceholder } from '#ui/operator'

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
    <LegalHosting :locale="locale" :self-hosting="selfHostingPlaceholder" />
    <LegalController :locale="locale" :operator="operatorPlaceholders" />
    <LegalRights :locale="locale" />
    <LegalEncryption :locale="locale" />
    <LegalLocalStorage :locale="locale" />
    <LegalServerLogs :locale="locale" :self-hosting="selfHostingPlaceholder" />
    <LegalContact :locale="locale" />
  </CustomLegalPage>
</template>
