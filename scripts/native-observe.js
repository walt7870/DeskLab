const { app } = require('electron')

function record(runtime, details) {
  process.stdout.write(`${JSON.stringify({ runtime, node: process.versions.node, modules: process.versions.modules, platform: process.platform, arch: process.arch, ...details })}\n`)
}

try {
  const Database = require('better-sqlite3')
  const db = new Database(':memory:')
  db.exec('create table notes (id integer primary key, body text)')
  db.prepare('insert into notes (body) values (?)').run('ABI fixture')
  const row = db.prepare('select body from notes').get()
  record(process.env.DESKLAB_NATIVE_RUNTIME || 'unknown', {
    result: 'loaded',
    nativePath: require.resolve('better-sqlite3'),
    row,
  })
  db.close()
} catch (error) {
  record(process.env.DESKLAB_NATIVE_RUNTIME || 'unknown', {
    result: 'rejected',
    error: error.message,
    code: error.code,
  })
}

if (process.versions.electron) app.quit()
