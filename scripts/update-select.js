const fs = require('node:fs')
const path = require('node:path')

const fixtureRoot = process.env.DESKLAB_UPDATE_FIXTURE || path.join(__dirname, '..', 'test-fixtures', 'update-fixture')
const current = { version: '1.0.0', platform: 'darwin', arch: 'arm64', channel: 'stable' }

function read(name) {
  return JSON.parse(fs.readFileSync(path.join(fixtureRoot, name), 'utf8'))
}

function select(metadata) {
  const candidates = metadata.releases
    .filter((release) => release.platform === current.platform)
    .filter((release) => release.arch === current.arch)
    .filter((release) => release.channel === current.channel)
    .filter((release) => release.version > current.version)
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
  return candidates[0] ?? null
}

for (const file of ['latest.json', 'wrong-arch.json', 'beta.json']) {
  const metadata = read(file)
  const selected = select(metadata)
  process.stdout.write(`${JSON.stringify({ file, current, selected, status: selected ? 'candidate-selected' : 'no-candidate' })}\n`)
}
