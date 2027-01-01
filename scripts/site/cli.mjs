#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
import { checkSite } from './check.mjs'

const usage = 'Usage: ui-site-check <directory of the built site>'

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage)
    return 0
  }
  if (args.length !== 1 || args[0].startsWith('-')) {
    console.error(usage)
    return 2
  }
  try {
    const { languages, problems } = checkSite(args[0])
    for (const problem of problems) console.error(problem)
    if (problems.length) return 1
    console.log(`Imprint and privacy page passed in ${languages.join(', ')}.`)
    return 0
  } catch (error) {
    console.error(error.message)
    return 1
  }
}

process.exitCode = main(process.argv.slice(2))
