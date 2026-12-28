<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountState, ProfileLabels, ProfileAccount } from '#ui/accounts'
import { displayName } from '#ui/accounts/actions'
import { decodePicture, drawCrop } from '#ui/accounts/picture'
const props = defineProps<{
  account: ProfileAccount
  state: AccountState
  labels: ProfileLabels
  cancel: string
}>()
const id = useId()
const name = ref(props.account.displayName ?? '')
const invalid = ref(false)
const nameInput = ref<{ $el: HTMLInputElement }>()
function editName() {
  invalid.value = false
  if (props.state.profileIssue === 'invalidName') props.state.dismiss()
}
function resetName() {
  name.value = props.account.displayName ?? ''
  invalid.value = false
  nameInput.value?.$el.focus()
}
async function saveName(clear = false) {
  const value = clear ? null : displayName(name.value)
  invalid.value = value === undefined
  if (value === undefined) {
    nameInput.value?.$el.focus()
    return
  }
  if (await props.state.saveProfile({ name: value })) resetName()
  else nameInput.value?.$el.focus()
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
  <fieldset class="grid min-w-0 gap-4" :disabled="state.pending">
    <div class="flex items-center gap-3">
      <CustomAvatar
        :account-id="account.id"
        :identity="account.displayName || account.email"
        :picture-url="account.pictureUrl"
        decorative
        class="size-14"
      />
      <span class="break-all">{{ account.displayName || account.email }}</span>
    </div>
    <form class="grid min-w-0 gap-2" @submit.prevent="saveName()">
      <UiLabel :for="id">{{ labels.name }}</UiLabel>
      <UiInput
        :id="id"
        ref="nameInput"
        v-model="name"
        :disabled="state.pending"
        :aria-describedby="id + '-hint'"
        :aria-invalid="invalid || state.profileIssue === 'invalidName'"
        @input="editName"
      />
      <p :id="id + '-hint'" class="text-sm text-muted-foreground">{{ labels.hint }}</p>
      <p v-if="invalid" role="alert">{{ labels.invalidName }}</p>
      <div class="flex flex-wrap gap-2">
        <UiButton type="submit">{{ labels.saveName }}</UiButton>
        <UiButton
          v-if="account.displayName"
          type="button"
          variant="outline"
          @click="saveName(true)"
          >{{ labels.clear }}</UiButton
        >
        <UiButton
          type="button"
          variant="ghost"
          @click="
            () => {
              state.dismiss()
              resetName()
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
