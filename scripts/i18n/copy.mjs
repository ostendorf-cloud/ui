// SPDX-License-Identifier: Apache-2.0

const names = [
  'Windkraft',
  'Alert Board',
  'GitCD',
  'CVE Notifier',
  'Inbox Agent',
  'Calbridge',
  'Cashflut',
  'Solobill',
  'Burnlink',
  'My Wishes',
  'Audio Router',
  'Release Me',
  'Static Server',
]

// Keep visible link labels. Mask destinations and code before looking for names.
const code = /(`+)[^\n]*?\1/g
const htmlCode = /<code(?=[\s>])[^>]*>[\s\S]*?<\/code\s*>/gi
const url = /\b[a-z][a-z\d+.-]*:\/\/[^\s<>"'`]+/gi
const domain = /\b(?:[\w.+-]+@)?(?:[\w-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#][^\s<>"'`]*)?/gi
const path = /(?:(?:[\w.@~%-]+\/|\/)[\w.@~%/-]+|\/(?=[?#]))(?:[?#][^\s<>"'`]*)?/g
const command = /\bhelm install\s+[\w-]+|--namespace[=\s]+[\w-]+|\bsolobill-push-subscription\b/g

export function maskHtmlCode(text) {
  // Keep the line breaks so Markdown findings can refer to the original lines.
  return text.replace(htmlCode, (match) => match.replace(/[^\n]+/g, ' '))
}

function prose(text) {
  return maskHtmlCode(text)
    .replace(code, ' ')
    .replace(/\]\([^\n)]*\)/g, '] ')
    .replace(/<[^<>]+>/g, ' ')
    .replace(url, ' ')
    .replace(domain, ' ')
    .replace(path, ' ')
    .replace(command, ' ')
}

const developerPatterns = [
  /\b(?:mise|task|git\s+clone)\b|--build\b/i,
  /\b(?:docker|podman|compose|go|pnpm|npm run)\s+build\b/i,
  /\b(?:clone|klone?)\s+(?:(?:the|das)\s+)?(?:repo(?:sitory)?|project|Projekt|Solobill)\b/i,
  /\b(?:build|compile|baue?|kompiliere?)\s+(?:(?:the|den|die|das)\s+)?(?:source|Quellcode|Quelltext|images?|Solobill)\b/i,
  /\b(?:from (?:the )?source(?: code)?|source[- ]builds?)\b/i,
  /\b(?:aus (?:dem )?quell(?:code|text)|aus (?:den )?quellen|(?:selbst|selber) (?:bauen|kompilieren))\b/i,
  /\bquell(?:code|text)\b[^.!?]*\b(?:bauen|kompilieren)\b/i,
]

export function copyChecker({ products = {}, exceptions = [], appName, landing = false }) {
  const rules = new Map(names.map((name) => [name, []]))
  if (appName) rules.set(appName, [])
  for (const [name, aliases] of Object.entries(products)) rules.set(name, aliases)

  const patterns = [...rules].map(([name, aliases]) => {
    const variants = [name, ...aliases].map((variant) => RegExp.escape(variant))
    variants.push(name.split(/\s+/).map(RegExp.escape).join('[\\s-]*'))
    return [
      name,
      new RegExp(`(?<![\\p{L}\\p{N}_])(?:${variants.join('|')})(?![\\p{L}\\p{N}_])`, 'giu'),
    ]
  })
  return (where, key, text, isMessage = true, scanText = text) => {
    if (exceptions.some((item) => item.file === where && item.key === key && item.text === text))
      return []
    const findings = []
    const add = (kind, detail) => findings.push({ kind, where, detail })
    const visible = prose(scanText)
    for (const [name, pattern] of patterns) {
      if (
        (isMessage && key === 'app.name' && name === appName && text !== appName) ||
        [...visible.matchAll(pattern)].some(([match]) => match !== name)
      ) {
        add('product-name', `${key}: ${JSON.stringify(text)}. Use ${name}.`)
      }
    }
    if (
      isMessage &&
      landing &&
      developerPatterns.some((pattern) => pattern.test(text.replace(url, ' ').replace(domain, ' ')))
    ) {
      add('developer-copy', `${key}: ${JSON.stringify(text)}`)
    }
    return findings
  }
}
