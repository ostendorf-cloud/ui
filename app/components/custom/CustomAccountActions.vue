<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { commandLabel } from '#ui/accounts/actions'
import type { AccountLabels, Command } from '#ui/accounts'
defineProps<{ commands: Command[]; labels: AccountLabels; pending: boolean }>()
defineEmits<{ choose: [command: Command] }>()
</script>
<template>
  <div class="flex flex-wrap gap-2">
    <UiButton
      v-for="(command, index) in commands"
      :key="command.action + index"
      class="h-auto min-h-10 max-w-full whitespace-normal"
      :disabled="pending"
      :variant="
        command.action === 'deletion'
          ? 'destructive'
          : command.action === 'login'
            ? 'default'
            : 'outline'
      "
      @click="$emit('choose', command)"
    >
      {{ commandLabel(labels, command.action)
      }}<span v-if="command.detail" class="break-all">{{ command.detail }}</span>
    </UiButton>
  </div>
</template>
