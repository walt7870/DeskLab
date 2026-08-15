const fs = require('node:fs')
const path = require('node:path')
const { app } = require('electron')

function record(operation, details) {
  process.stdout.write(`${JSON.stringify({ operation, ...details })}\n`)
}

app.whenReady().then(() => {
  const archivePath = process.env.DESKLAB_ASAR_PATH
  if (!archivePath) throw new Error('DESKLAB_ASAR_PATH is required')

  const packagePath = path.join(archivePath, 'package.json')
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))
  record('read-inside-asar', {
    archivePath,
    packagePath,
    name: packageJson.name,
    version: packageJson.version,
  })

  record('list-inside-asar', {
    entries: fs.readdirSync(archivePath).filter((entry) => !entry.startsWith('.')).sort(),
  })

  try {
    fs.writeFileSync(path.join(archivePath, 'write-test.txt'), 'should fail')
    record('write-inside-asar', { result: 'unexpected-success' })
  } catch (error) {
    record('write-inside-asar', { result: 'rejected', code: error.code, message: error.message })
  }

  const originalCwd = process.cwd()
  try {
    process.chdir(archivePath)
    record('chdir-inside-asar', { result: 'unexpected-success', cwd: process.cwd() })
  } catch (error) {
    record('chdir-inside-asar', { result: 'rejected', code: error.code, message: error.message })
  } finally {
    process.chdir(originalCwd)
  }

  app.quit()
})
