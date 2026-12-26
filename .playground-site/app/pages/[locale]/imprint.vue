<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { operatorPlaceholders } from '#ui/operator'

const { locale, t } = useSite()
</script>

<template>
  <CustomLegalPage
    :title="t.imprint"
    :locale="locale"
    :operator="operatorPlaceholders"
    :missing-label="t.missing"
    german-to="/de-DE/imprint"
  >
    <CustomLegalOperator kind="imprint" :locale="locale" :operator="operatorPlaceholders" />
  </CustomLegalPage>
</template>
