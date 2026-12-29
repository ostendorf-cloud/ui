// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { ESLint } from 'eslint'
import shared, { templates } from '../app/eslint.mjs'
const lint = new ESLint({ overrideConfig: [shared, templates] })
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
