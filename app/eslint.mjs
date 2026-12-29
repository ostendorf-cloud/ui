// SPDX-License-Identifier: Apache-2.0
const theme = 'Use CustomUserMenu, CustomThemeSwitch or CustomHeaderControls to choose a theme.'
export default {
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector:
          'AssignmentExpression[left.type="MemberExpression"][left.property.name="preference"]',
        message: theme,
      },
    ],
  },
}
export const templates = {
  files: ['**/*.vue'],
  rules: {
    'vue/no-restricted-syntax': [
      'error',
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
