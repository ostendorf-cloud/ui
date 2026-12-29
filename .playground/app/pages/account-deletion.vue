<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { takeMailLink, accountDeletionLabels, type MailLink } from '#ui/accounts'
import { fixture } from '../accounts/fixture'
import { english, german } from '../accounts/labels'
const de = useRoute().query.lang === 'de-DE'
const labels = {
  ...(de ? german : english),
  accountDeletion: accountDeletionLabels[de ? 'de-DE' : 'en-US'],
}
const requests = ref<string[]>([])
const mobile = useRoute().query.mobile
const config = fixture(
  mobile === 'fail' ? 'mobileEraseError' : mobile === 'yes' ? 'mobileMail' : 'deleteMail',
  requests.value,
)
const router = useRouter()
const ready = ref(false)
const link = shallowRef<MailLink>()
onMounted(async () => {
  link.value = await takeMailLink(router, 'deletion')
  ready.value = true
  await nextTick()
  link.value = undefined
})
</script>
<template>
  <div>
    <CustomAccountDeletionPage
      v-if="ready"
      :labels="labels"
      :config="config"
      :link="link"
      :consequences="de ? 'Alle Notizen werden gelöscht.' : 'All notes will be deleted.'"
      @deleted="requests.push('Completed')"
    />
    <p>Demo fragment: 43 lowercase a characters.</p>
    <details>
      <summary>Demo requests</summary>
      {{ requests.join(' ') }}
    </details>
  </div>
</template>
