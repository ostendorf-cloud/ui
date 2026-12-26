// SPDX-License-Identifier: Apache-2.0
import type { Slot } from 'vue'

export const SlotContent = (props: { content?: Slot }) => props.content?.()
SlotContent.props = ['content']
