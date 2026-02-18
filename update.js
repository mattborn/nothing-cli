#!/usr/bin/env node
const { execSync } = require('child_process')
const path = require('path')
const { findBaseCommit, readFileRules } = require('./utils')

const baseRepo = 'https://github.com/mattborn/nothing-static.git'
const targetRepo = path.resolve(process.argv[2])

if (!process.argv[2]) {
  console.error('Usage: node nothing-cli/update <project-path>')
  process.exit(1)
}

const run = (cmd, cwd = targetRepo) =>
  execSync(cmd, { cwd, encoding: 'utf8' }).trim()

// Load file rules from files.csv
const fileRules = new Map(readFileRules().map(r => [r.file, { action: r.action, notes: r.notes }]))

// Get latest nothing-static commit from GitHub
const latestBase = run(`git ls-remote ${baseRepo} HEAD | cut -f1`, process.cwd())
console.log(`📦 Latest nothing-static: ${latestBase.slice(0, 7)}`)

// Find the current nothing-static base commit
const currentBase = findBaseCommit(targetRepo)
if (!currentBase) {
  console.error('❌ Could not find "with nothing-cli" commit')
  process.exit(1)
}
console.log(`📍 Current base: ${currentBase.slice(0, 7)}`)

if (currentBase === latestBase) {
  console.log('✅ Already up to date!')
  process.exit(0)
}

// Create backup
const backup = `backup-${Date.now()}`
execSync(`git branch ${backup}`, { cwd: targetRepo, stdio: 'inherit' })
console.log(`💾 Created backup branch: ${backup}`)

// Fetch the new base commit
execSync(`git fetch ${baseRepo}`, { cwd: targetRepo, stdio: 'inherit' })

// Rebase all project commits onto new nothing-static
try {
  execSync(`git rebase --onto ${latestBase} ${currentBase}`, { cwd: targetRepo, stdio: 'inherit' })
  console.log(`\n✅ Updated to latest nothing-static!`)
  console.log(`🔄 To undo: git reset --hard ${backup}`)
  console.log(`\n🧹 Review ${path.basename(targetRepo)} for redundancies after updating nothing-static ${currentBase.slice(0, 7)} → ${latestBase.slice(0, 7)}. Check src/global.css, src/global.js, src/layout.html for any code that duplicates functionality now in the base.`)
} catch (error) {
  console.log(`\n⚠️  Rebase paused due to conflicts`)
  console.log(`\n📋 Copy this prompt to Claude to resolve conflicts:\n`)

  const byAction = action => Array.from(fileRules.entries()).filter(([_, r]) => r.action === action)
  const byActionPrefix = prefix => Array.from(fileRules.entries()).filter(([_, r]) => r.action?.startsWith(prefix))

  const prompt = `Resolve merge conflicts with these rules:

LOCK files (use git checkout --ours <file>):
${byAction('lock').map(([f]) => `  - ${f}`).join('\n')}

MERGE files (resolve conflicts manually, prefer project customizations):
${byAction('merge').map(([f, r]) => `  - ${f}${r.notes ? ` — ${r.notes}` : ''}`).join('\n')}

SKIP files (use git checkout --theirs <file>):
${byAction('skip').map(([f]) => `  - ${f}`).join('\n')}

MOVE files (git checkout --theirs <src>, copy content to <dest>, git rm <src>, git add <dest>):
${byActionPrefix('move:').map(([f, r]) => `  - ${f} → ${r.action.split(':')[1]}`).join('\n')}

After resolving, add files and run: git rebase --continue`

  console.log(prompt)
  console.log(`\n🔄 To undo: git reset --hard ${backup}`)

  try {
    const { spawn } = require('child_process')
    const pbcopy = spawn('pbcopy')
    pbcopy.stdin.write(prompt)
    pbcopy.stdin.end()
    console.log(`\n✅ Prompt copied to clipboard!`)
  } catch (e) {}
}
