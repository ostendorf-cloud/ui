<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountState, ProfileLabels, ProfileAccount } from '#ui/accounts'
import { displayName, profileName } from '#ui/accounts/actions'
import { decodePicture, drawCrop } from '#ui/accounts/picture'
const props = defineProps<{
  account: ProfileAccount
  state: AccountState
  labels: ProfileLabels
  cancel: string
}>()
const id = useId()
type Name = 'displayName' | 'firstName' | 'lastName'
const names = reactive({ displayName: '', firstName: '', lastName: '' })
const invalid = ref<Name>()
const submitted = ref<Name>()
const fields = computed(
  () =>
    [
      {
        key: 'displayName',
        label: props.labels.name,
        clear: props.labels.clear,
        autocomplete: 'nickname',
      },
      ...(props.labels.names
        ? ([
            {
              key: 'firstName',
              label: props.labels.names.firstName,
              clear: props.labels.names.clearFirstName,
              autocomplete: 'given-name',
            },
            {
              key: 'lastName',
              label: props.labels.names.lastName,
              clear: props.labels.names.clearLastName,
              autocomplete: 'family-name',
            },
          ] as const)
        : []),
    ] as const,
)
for (const key of ['displayName', 'firstName', 'lastName'] as const) {
  watch(
    () => props.account[key],
    (value) => {
      names[key] = value ?? ''
    },
    { immediate: true },
  )
}
const identity = computed(() => profileName(props.account) || props.account.email)
function editName() {
  invalid.value = undefined
  if (props.state.profileIssue === 'invalidName') props.state.dismiss()
}
function focusName(key: Name) {
  document.getElementById(id + '-' + key)?.focus()
}
function resetName(key: Name) {
  names[key] = props.account[key] ?? ''
  invalid.value = undefined
  focusName(key)
}
async function saveName(key: Name, clear = false) {
  submitted.value = key
  const value = clear ? null : displayName(names[key])
  invalid.value = value === undefined ? key : undefined
  if (value === undefined) {
    focusName(key)
    return
  }
  if (!clear && props.labels.names && value === props.account[key]) return
  const change =
    key === 'displayName'
      ? { name: value }
      : key === 'firstName'
        ? { firstName: value }
        : { lastName: value }
  const saved = await props.state.saveProfile(change)
  await nextTick()
  if (saved) resetName(key)
  else focusName(key)
}
const picker = ref<{ $el: HTMLInputElement }>()
const canvas = ref<HTMLCanvasElement>()
const image = shallowRef<ImageBitmap>()
const error = ref<'large' | 'invalidPicture'>()
const position = reactive({ horizontal: 50, vertical: 50, zoom: 100 })
const controls = ['horizontal', 'vertical', 'zoom'] as const
let generation = 0
function discard() {
  generation++
  image.value?.close()
  image.value = undefined
  error.value = undefined
  Object.assign(position, { horizontal: 50, vertical: 50, zoom: 100 })
  if (picker.value) picker.value.$el.value = ''
}
onBeforeUnmount(discard)
function cancelPicture() {
  discard()
  picker.value?.$el.focus()
}
async function select() {
  const file = picker.value?.$el.files?.[0]
  if (!file) return
  discard()
  props.state.dismiss()
  const version = generation
  const result = await decodePicture(file)
  if (typeof result === 'string') {
    if (version === generation) error.value = result
  } else if (version === generation) image.value = result
  else result.close()
}
watchPostEffect(() => {
  if (canvas.value && image.value)
    drawCrop(canvas.value, image.value, position.horizontal, position.vertical, position.zoom)
})
async function savePicture(remove = false) {
  const version = generation
  const blob = remove
    ? null
    : await new Promise<Blob | null>((resolve) => canvas.value!.toBlob(resolve, 'image/jpeg', 0.95))
  if (version !== generation) return
  if (!remove && !blob) {
    error.value = 'invalidPicture'
    return
  }
  if (await props.state.saveProfile({ picture: blob })) cancelPicture()
  else picker.value?.$el.focus()
}
</script>
<template>
  <fieldset
    data-ui-account-part="profile editor"
    class="grid min-w-0 gap-4"
    :disabled="state.pending"
  >
    <div class="flex items-center gap-3">
      <CustomAvatar
        :account-id="account.id"
        :identity="identity"
        :picture-url="account.pictureUrl"
        decorative
        class="size-14"
      />
      <span class="break-all">{{ identity }}</span>
    </div>
    <form
      v-for="field in fields"
      :key="field.key"
      class="grid min-w-0 gap-2"
      @submit.prevent="saveName(field.key)"
    >
      <UiLabel :for="id + '-' + field.key">{{ field.label }}</UiLabel>
      <UiInput
        :id="id + '-' + field.key"
        v-model="names[field.key]"
        :disabled="state.pending"
        :autocomplete="field.autocomplete"
        :aria-describedby="id + '-hint'"
        :aria-invalid="
          invalid === field.key || (state.profileIssue === 'invalidName' && submitted === field.key)
        "
        @input="editName"
      />
      <p
        v-if="field.key === 'displayName'"
        :id="id + '-hint'"
        class="text-sm text-muted-foreground"
      >
        {{ labels.hint }}
      </p>
      <p v-if="invalid === field.key" role="alert">{{ labels.invalidName }}</p>
      <div class="flex flex-wrap gap-2">
        <UiButton
          type="submit"
          :disabled="!!labels.names && names[field.key] === (account[field.key] ?? '')"
          >{{ labels.saveName }}</UiButton
        >
        <UiButton
          v-if="account[field.key]"
          type="button"
          variant="outline"
          @click="saveName(field.key, true)"
          >{{ field.clear }}</UiButton
        >
        <UiButton
          type="button"
          variant="ghost"
          @click="
            () => {
              state.dismiss()
              resetName(field.key)
            }
          "
          >{{ cancel }}</UiButton
        >
      </div>
    </form>
    <div class="grid min-w-0 gap-2">
      <UiLabel :for="id + '-file'">{{
        account.pictureVersion ? labels.replace : labels.picture
      }}</UiLabel>
      <UiInput
        :id="id + '-file'"
        ref="picker"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        :disabled="state.pending"
        @input.capture="select"
      />
      <p v-if="error" role="alert">{{ labels[error] }}</p>
      <template v-if="image">
        <canvas
          ref="canvas"
          width="256"
          height="256"
          role="img"
          :aria-label="labels.preview"
          class="max-w-full justify-self-center rounded-md"
        />
        <label v-for="control in controls" :key="control" class="grid gap-1 text-sm"
          >{{ labels[control] }}
          <input
            v-model.number="position[control]"
            type="range"
            :min="control === 'zoom' ? 100 : 0"
            :max="control === 'zoom' ? 400 : 100"
            class="h-10 w-full accent-primary focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </template>
      <div class="flex flex-wrap gap-2">
        <UiButton v-if="image" @click="savePicture()">{{ labels.savePicture }}</UiButton>
        <UiButton
          v-if="image || error"
          variant="outline"
          @click="
            () => {
              state.dismiss()
              cancelPicture()
            }
          "
          >{{ cancel }}</UiButton
        >
        <UiButton v-else-if="account.pictureVersion" variant="outline" @click="savePicture(true)">{{
          labels.remove
        }}</UiButton>
      </div>
    </div>
  </fieldset>
</template>
