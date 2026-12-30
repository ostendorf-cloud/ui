// SPDX-License-Identifier: Apache-2.0

const opposite = new Map([
  ['enable', 'disable'],
  ['enabled', 'disabled'],
  ['on', 'off'],
  ['activate', 'deactivate'],
  ['aktivieren', 'deaktivieren'],
  ['ein', 'aus'],
  ['aktiv', 'inaktiv'],
])

function label(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node?.type === 'MemberExpression') return node.property.name ?? label(node.property)
  if (node?.type === 'CallExpression') return label(node.arguments[0])
  if (node?.type === 'TemplateLiteral' && !node.expressions.length)
    return node.quasis[0].value.cooked
  return ''
}

function changesState(left, right) {
  const words = (text) =>
    text
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .filter(Boolean)
  const a = words(left)
  const b = words(right)
  if (a.length !== b.length) return false
  const changed = a.filter((word, index) => word !== b[index])
  if (changed.length !== 1) return false
  const first = changed[0]
  const second = b[a.indexOf(first)]
  return opposite.get(first) === second || opposite.get(second) === first
}

function labelExpressions(element) {
  return element.children.flatMap((child) =>
    child.type === 'VElement' ? labelExpressions(child) : [child.expression],
  )
}

function branchText(element) {
  return element.children
    .map((child) => {
      if (child.type === 'VElement') return branchText(child)
      if (child.type === 'VText') return child.value
      return label(child.expression)
    })
    .join(' ')
}

function changesBranchState(element) {
  let previous
  for (const child of element.children) {
    if (child.type === 'VText' && !child.value.trim()) continue
    if (child.type === 'VElement' && changesBranchState(child)) return true
    const directives = child.startTag?.attributes
      .filter((attr) => attr.directive)
      .map((attr) => attr.key.name.name)
    if (
      previous &&
      directives?.includes('else') &&
      changesState(branchText(previous), branchText(child))
    )
      return true
    previous = directives?.includes('if') ? child : undefined
  }
  return false
}

export const settingButton = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { switch: 'Use a switch with a stable label for an on or off setting.' },
  },
  create(context) {
    const parser = context.sourceCode.parserServices
    if (!parser.defineTemplateBodyVisitor) return {}
    const toggles = new Set()
    const conditional = (node) =>
      node?.type === 'ConditionalExpression' &&
      changesState(label(node.consequent), label(node.alternate))
    return parser.defineTemplateBodyVisitor(
      {
        VElement(element) {
          if (!/^(?:button|.*Button|.*-button)$/.test(element.rawName)) return
          const check = (node) =>
            conditional(node) ||
            toggles.has(node?.name) ||
            (node?.type === 'CallExpression' && check(node.arguments[0]))
          const expressions = [
            ...labelExpressions(element),
            ...element.startTag.attributes
              .filter((attr) => ['aria-label', 'title'].includes(attr.key.argument?.name))
              .map((attr) => attr.value?.expression),
          ]
          if (changesBranchState(element) || expressions.some(check))
            context.report({ node: element, messageId: 'switch' })
        },
      },
      {
        VariableDeclarator(node) {
          const value = node.init
          if (value?.type === 'CallExpression' && value.callee.name === 'computed') {
            const body = value.arguments[0]?.body
            if (conditional(body)) toggles.add(node.id.name)
          }
          if (conditional(value)) toggles.add(node.id.name)
        },
      },
    )
  },
}
