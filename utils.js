const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const findBaseCommit = dir => {
  try {
    // New style: commit body contains "Updated nothing-static to <full-sha>"
    const newStyle = execSync('git log --grep="Updated nothing-static to" --format=%B --max-count=1', {
      cwd: dir,
      encoding: 'utf8',
    }).trim()
    if (newStyle) {
      const match = newStyle.match(/Updated nothing-static to ([a-f0-9]{40})/)
      if (match) return match[1]
    }
    // Old style: parent of "Initialized with nothing-cli" commit
    const markerCommit = execSync('git log --grep="with nothing-cli" --format=%H --max-count=1', {
      cwd: dir,
      encoding: 'utf8',
    }).trim()
    if (!markerCommit) return null
    return execSync(`git rev-parse ${markerCommit}^`, {
      cwd: dir,
      encoding: 'utf8',
    }).trim()
  } catch {
    return null
  }
}

const readFileRules = () => {
  const csv = fs.readFileSync(path.join(__dirname, 'files.csv'), 'utf8')
  return csv
    .split('\n')
    .slice(1)
    .filter(line => line.trim())
    .map(line => {
      const [file, action, notes] = line.split(',')
      return { action, file, notes }
    })
}

module.exports = { findBaseCommit, readFileRules }
