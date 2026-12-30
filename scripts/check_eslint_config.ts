// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { ESLint } from 'eslint'
import shared, { templates } from '../app/eslint.mjs'
const lint = new ESLint({ overrideConfig: [shared, templates] })
const repository = new ESLint()
for (const [source, count] of [
  ["<UiButton>{{ enabled ? 'Disable' : 'Enable' }}</UiButton>", 1],
  ["<button :aria-label=\"active ? t('off') : t('on')\">Save</button>", 1],
  ['<button><span v-if="enabled">On</span><span v-else>Off</span></button>', 1],
  ['<button><span><b v-if="active">On</b><b v-else>Off</b></span></button>', 1],
  ['<button><span><b v-if="busy">Save</b><b v-else>Saving</b></span></button>', 0],
  ['<button><span v-if="active"><b>On</b></span><span v-else><b>Off</b></span></button>', 1],
  ['<button><span v-if="busy"><b>Save</b></span><span v-else><b>Saving</b></span></button>', 0],
  ['<UiButton>{{ active ? labels.disableMail : labels.enableMail }}</UiButton>', 1],
  ["<button><span>{{ active ? 'On' : 'Off' }}</span></button>", 1],
  ["<button><span>{{ busy ? 'Save' : 'Saving' }}</span></button>", 0],
  ["<UiSwitch>{{ enabled ? 'On' : 'Off' }}</UiSwitch>", 0],
  ["<button>{{ busy ? 'Saving' : 'Save' }}</button>", 0],
  ["<button>{{ enabled ? 'Enable email' : 'Disable calls' }}</button>", 0],
] as const) {
  const [result] = await repository.lintText('<template>' + source + '</template>', {
    filePath: 'app/Example.vue',
  })
  const messages = result!.messages.filter((m) => m.ruleId === 'ui/setting-button')
  assert.equal(messages.length, count, source)
  for (const message of messages) assert.match(message.message, /Use a switch/)
}
for (const [source, count] of [
  ['<script setup>mode.preference="dark"</script>', 1],
  ['<template><button @click="mode.preference = &quot;dark&quot;"/></template>', 1],
  ['<template><CustomLocaleFlag/></template>', 1],
  ['<template><Select v-model="mode.preference"/></template>', 1],
  ['<template><CustomUserMenu/><CustomHeaderControls/></template>', 0],
] as const) {
  const [result] = await lint.lintText(source, { filePath: 'app/Example.vue' })
  assert.equal(
    result!.messages.filter((m) => m.ruleId?.endsWith('no-restricted-syntax')).length,
    count,
    source,
  )
}
