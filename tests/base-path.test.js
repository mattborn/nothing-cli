const assert = require('assert')
const fs = require('fs')
const path = require('path')
const test = require('node:test')

const cname = path.join(__dirname, 'CNAME')
const layout = fs.readFileSync(path.join(__dirname, 'src', 'layout.html'), 'utf8')
const pageContent = file => fs.readFileSync(path.join(__dirname, 'src', file), 'utf8')
const getLine = (html, token) => html.split('\n').find(line => line.includes(token))?.trim() || ''

const renderPage = (repoName, pageName, fileName, filePath, isDev = false) => {
  // Mirrors nothing-static/build.js base-path line:
  // const basePath = isDev || fs.existsSync('CNAME') ? '/' : `/${repoName}/`
  const basePath = isDev || fs.existsSync(cname) ? '/' : `/${repoName}/`
  // Mirrors nothing-static/build.js page-base line:
  // const pageBase = pageName === 'home' ? basePath : `${basePath}${pageName}/`
  const pageBase = pageName === 'home' ? basePath : `${basePath}${pageName}/`
  // Mirrors nothing-static/build.js styles injection shape:
  // const styles = fs.existsSync(cssPath) ? `<link rel="stylesheet" href="${htmlFileName}.css" />` : ''
  const styles = `<link rel="stylesheet" href="${fileName}.css" />`
  return layout
    .replaceAll('{base}', basePath)
    .replaceAll('{content}', pageContent(filePath))
    .replaceAll('{pageBase}', pageBase)
    .replaceAll('{styles}', styles)
}

test('without CNAME uses repo base path', t => {
  fs.rmSync(cname, { force: true })
  const home = renderPage('founder', 'home', 'home', 'home.html')
  const app = renderPage('founder', 'app', 'app', path.join('app', 'app.html'))
  t.diagnostic(`home base line: ${getLine(home, '<base ')}`)
  t.diagnostic(`home pageBase line: ${getLine(home, 'page-base')}`)
  t.diagnostic(`home global css line: ${getLine(home, 'global.css')}`)
  t.diagnostic(`app pageBase line: ${getLine(app, 'page-base')}`)
  t.diagnostic(`app styles line: ${getLine(app, 'app.css')}`)
  assert.ok(home.includes('<base href="/founder/" />'))
  assert.ok(home.includes('content="/founder/" name="page-base"'))
  assert.ok(home.includes('href="/founder/global.css"'))
  assert.ok(home.includes('src="/founder/global.js"'))
  assert.ok(app.includes('<base href="/founder/app/" />'))
  assert.ok(app.includes('content="/founder/app/" name="page-base"'))
  assert.ok(app.includes('href="app.css"'))
})

test('with CNAME uses root base path', t => {
  const hadCname = fs.existsSync(cname)
  const originalCname = hadCname ? fs.readFileSync(cname, 'utf8') : ''
  fs.writeFileSync(cname, 'founder.example.com\n')
  try {
    const home = renderPage('founder', 'home', 'home', 'home.html')
    const app = renderPage('founder', 'app', 'app', path.join('app', 'app.html'))
    t.diagnostic(`home base line: ${getLine(home, '<base ')}`)
    t.diagnostic(`home pageBase line: ${getLine(home, 'page-base')}`)
    t.diagnostic(`home global css line: ${getLine(home, 'global.css')}`)
    t.diagnostic(`app pageBase line: ${getLine(app, 'page-base')}`)
    t.diagnostic(`app styles line: ${getLine(app, 'app.css')}`)
    assert.ok(home.includes('<base href="/" />'))
    assert.ok(home.includes('content="/" name="page-base"'))
    assert.ok(home.includes('href="/global.css"'))
    assert.ok(home.includes('src="/global.js"'))
    assert.ok(app.includes('<base href="/app/" />'))
    assert.ok(app.includes('content="/app/" name="page-base"'))
    assert.ok(app.includes('href="app.css"'))
  } finally {
    if (hadCname) fs.writeFileSync(cname, originalCname)
    else fs.rmSync(cname, { force: true })
  }
})
