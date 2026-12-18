<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { FileText } from '@lucide/vue'
import { useHighlightedCode } from '#ui/components/ui/code-block'

const messages = [
  { id: 'm1', role: 'user', text: 'Which runner takes the task?' },
  { id: 'm2', role: 'agent', text: 'The runner with the free slot, so runner two.' },
  { id: 'm3', role: 'user', text: 'Good, start it.' },
]

const code = 'const answer = 42\nconsole.log(answer)'
const lines = useHighlightedCode(
  () => code,
  () => 'typescript',
)
const submitted = ref('')

function onSubmit(event: Event) {
  event.preventDefault()
  submitted.value = JSON.stringify(
    Object.fromEntries(new FormData(event.target as HTMLFormElement)),
  )
}
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Conversation</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Message, bubble, marker and scroller</h2>
      <div class="h-72 max-w-lg rounded-md border">
        <UiMessageScrollerProvider auto-scroll default-scroll-position="last-anchor">
          <UiMessageScroller>
            <UiMessageScrollerViewport>
              <UiMessageScrollerContent class="gap-3 p-3">
                <UiMarker variant="separator"><UiMarkerContent>Today</UiMarkerContent></UiMarker>
                <UiMessageScrollerItem
                  v-for="message in messages"
                  :key="message.id"
                  :message-id="message.id"
                  :scroll-anchor="message.role === 'user'"
                >
                  <UiMessage :align="message.role === 'user' ? 'end' : 'start'">
                    <UiMessageContent>
                      <UiBubble
                        :variant="message.role === 'user' ? 'default' : 'secondary'"
                        :align="message.role === 'user' ? 'end' : 'start'"
                      >
                        <UiBubbleContent>{{ message.text }}</UiBubbleContent>
                      </UiBubble>
                    </UiMessageContent>
                  </UiMessage>
                </UiMessageScrollerItem>
              </UiMessageScrollerContent>
            </UiMessageScrollerViewport>
            <UiMessageScrollerButton direction="end" />
          </UiMessageScroller>
        </UiMessageScrollerProvider>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Attachment</h2>
      <UiAttachmentGroup>
        <UiAttachment>
          <UiAttachmentMedia><FileText /></UiAttachmentMedia>
          <UiAttachmentContent>
            <UiAttachmentTitle>plan.md</UiAttachmentTitle>
            <UiAttachmentDescription>4 KB</UiAttachmentDescription>
          </UiAttachmentContent>
        </UiAttachment>
      </UiAttachmentGroup>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Trace</h2>
      <UiTrace class="max-w-lg">
        <UiTraceLine>
          <UiTraceTitle>Read the repository</UiTraceTitle>
        </UiTraceLine>
        <UiTraceLine status="running">
          <UiTraceTitle>Run the tests</UiTraceTitle>
        </UiTraceLine>
        <UiTraceLine status="error">
          <UiTraceTitle>Push the branch</UiTraceTitle>
        </UiTraceLine>
      </UiTrace>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Code block</h2>
      <UiCodeBlock class="max-w-lg">
        <UiCodeBlockHeader>
          <UiCodeBlockTitle>answer.ts</UiCodeBlockTitle>
          <UiCodeBlockActions><UiCodeBlockCopyButton :value="code" /></UiCodeBlockActions>
        </UiCodeBlockHeader>
        <UiCodeBlockContent>
          <UiCodeBlockLine v-for="(line, i) in lines" :key="i">
            <UiCodeBlockToken v-for="(token, j) in line" :key="j" :token="token" />
          </UiCodeBlockLine>
        </UiCodeBlockContent>
      </UiCodeBlock>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Questionnaire</h2>
      <UiQuestionnaire
        class="max-w-lg"
        :items="[
          { name: 'direction', required: true },
          { name: 'timing', required: true },
        ]"
        @submit="onSubmit"
      >
        <UiQuestionnaireProgress />
        <UiQuestionnaireItem name="direction" required>
          <UiQuestionnaireTitle>Which direction should the agent take?</UiQuestionnaireTitle>
          <UiQuestionnaireDescription>Pick one option.</UiQuestionnaireDescription>
          <UiQuestionnaireChoices>
            <UiQuestionnaireChoice value="timeline">Timeline</UiQuestionnaireChoice>
            <UiQuestionnaireChoice value="approvals">Approvals</UiQuestionnaireChoice>
          </UiQuestionnaireChoices>
          <UiQuestionnaireError />
        </UiQuestionnaireItem>
        <UiQuestionnaireItem name="timing" required>
          <UiQuestionnaireTitle>When should work begin?</UiQuestionnaireTitle>
          <UiQuestionnaireChoices>
            <UiQuestionnaireChoice value="now">Start now</UiQuestionnaireChoice>
            <UiQuestionnaireChoice value="backlog">Add it to the backlog</UiQuestionnaireChoice>
          </UiQuestionnaireChoices>
          <UiQuestionnaireError />
        </UiQuestionnaireItem>
        <UiQuestionnaireActions>
          <UiQuestionnairePrevious />
          <UiQuestionnaireNext />
          <UiQuestionnaireSubmit />
        </UiQuestionnaireActions>
      </UiQuestionnaire>
      <p v-if="submitted" class="text-sm text-muted-foreground">{{ submitted }}</p>
    </section>
  </div>
</template>
