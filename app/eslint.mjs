// SPDX-License-Identifier: Apache-2.0
import { settingButton } from './setting-button.mjs'
const theme = 'Use CustomUserMenu, CustomThemeSwitch or CustomHeaderControls to choose a theme.'
const preferenceAssignment = {
  selector: 'AssignmentExpression[left.type="MemberExpression"][left.property.name="preference"]',
  message: theme,
}
export default {
  rules: {
    'no-restricted-syntax': ['error', preferenceAssignment],
  },
}
export const templates = {
  files: ['**/*.vue'],
  plugins: { ui: { rules: { 'setting-button': settingButton } } },
  rules: {
    'ui/setting-button': 'error',
    'vue/no-restricted-syntax': [
      'error',
      preferenceAssignment,
      {
        selector: 'VElement[rawName=/LocaleFlag$/]',
        message:
          'Use CustomUserMenu, CustomLanguageSwitch or CustomHeaderControls to choose a language.',
      },
      {
        selector: 'VAttribute[key.name.name="model"][value.expression.property.name="preference"]',
        message: theme,
      },
    ],
  },
}
