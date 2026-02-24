#!/usr/bin/env node
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const BASE_DIR = path.join(process.env.HOME, 'Code', 'code-2025', 'superworkers')
const SOURCE_DIR = path.join(process.env.HOME, 'Code', 'pando', 'superwork.ing')

const REPOS = [
  { name: 'dev', brand: 0, cname: 'superwork.dev', remote: 'git@github.com:superworkers/dev.git' },
  { name: 'me', brand: 2, cname: 'superwork.me', remote: 'git@github.com:superworkers/me.git' },
  { name: 'studio', brand: 3, cname: 'superwork.studio', remote: 'git@github.com:superworkers/studio.git' },
  { name: 'vc', brand: 4, cname: 'superwork.vc', remote: 'git@github.com:superworkers/vc.git' },
]

const exec = (cmd, cwd) => {
  try {
    return execSync(cmd, { cwd, stdio: 'inherit' })
  } catch (error) {
    console.error(`❌ Command failed: ${cmd}`)
    process.exit(1)
  }
}

console.log('🔄 Syncing superworkers repos\n')

REPOS.forEach(repo => {
  const repoDir = path.join(BASE_DIR, repo.name)

  console.log(`📦 Processing ${repo.name}`)

  // Remove existing directory
  fs.rmSync(repoDir, { recursive: true, force: true })

  // Clone superwork.ing repo
  exec(`git clone git@github.com:superworkers/superworkers.github.io.git ${repo.name}`, BASE_DIR)

  // Update BRAND in global.js
  const globalJsPath = path.join(repoDir, 'src', 'global.js')
  let globalJs = fs.readFileSync(globalJsPath, 'utf8')
  globalJs = globalJs.replace(/const BRAND = \d+/, `const BRAND = ${repo.brand}`)
  fs.writeFileSync(globalJsPath, globalJs)

  // Update CNAME
  const cnamePath = path.join(repoDir, 'CNAME')
  fs.writeFileSync(cnamePath, repo.cname)

  // Update package.json name
  const packageJsonPath = path.join(repoDir, 'package.json')
  let packageJson = fs.readFileSync(packageJsonPath, 'utf8')
  packageJson = packageJson.replace(/"name": "superwork\.ing"/, `"name": "${repo.cname}"`)
  fs.writeFileSync(packageJsonPath, packageJson)

  // Update git remote
  exec(`git remote set-url origin ${repo.remote}`, repoDir)

  console.log(`✅ ${repo.name} synced (ready to force push)\n`)
})

console.log('✅ All repos synced!')
