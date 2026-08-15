import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const require = createRequire(import.meta.url)
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const electronBinary = require('electron')

test('DeskLab reaches the runtime panel through the Electron startup chain', async () => {
  const child = spawn(electronBinary, ['.'], {
    cwd: projectRoot,
    env: {
      ...process.env,
      DESKLAB_SMOKE: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  let stdout = ''
  let stderr = ''

  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    stdout += chunk
  })
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })

  const timeout = setTimeout(() => child.kill('SIGKILL'), 30_000)
  const exitCode = await new Promise((resolve) => child.once('close', resolve))
  clearTimeout(timeout)

  assert.equal(exitCode, 0, `Electron exited with ${exitCode}\n${stderr}`)

  const events = stdout
    .split('\n')
    .filter((line) => line.startsWith('{'))
    .map((line) => JSON.parse(line))

  const eventNames = events.map(({ event }) => event)
  const requiredEvents = [
    'main-module-loaded',
    'app-ready-event',
    'when-ready-resolved',
    'create-window-start',
    'renderer-navigation-start',
    'renderer-dom-ready',
    'renderer-finish-load',
    'smoke-ui-observed',
    'before-quit',
  ]

  for (const eventName of requiredEvents) {
    assert.ok(eventNames.includes(eventName), `missing ${eventName}\n${stdout}`)
  }

  for (let index = 1; index < requiredEvents.length; index += 1) {
    assert.ok(
      eventNames.indexOf(requiredEvents[index - 1]) < eventNames.indexOf(requiredEvents[index]),
      `${requiredEvents[index - 1]} must precede ${requiredEvents[index]}\n${stdout}`,
    )
  }

  const bootEvent = events.find(({ event }) => event === 'main-module-loaded')
  assert.equal(bootEvent.versions.electron, '43.3.0')
  assert.match(bootEvent.versions.chrome, /^\d+\./)
  assert.match(bootEvent.versions.node, /^\d+\./)

  const uiEvent = events.find(({ event }) => event === 'smoke-ui-observed')
  assert.match(uiEvent.runtimeText, /Electron 43\.3\.0/)
  assert.match(uiEvent.runtimeText, /Chromium \d+/)
  assert.match(uiEvent.runtimeText, /Node\.js \d+/)

  const ipcEvent = events.find(({ event }) => event === 'smoke-ipc-observed')
  assert.match(ipcEvent.demoFileText, /DeskLab/)
  assert.match(ipcEvent.demoFileText, /narrow, validated IPC capability/)
})

test('DeskLab records the close-to-quit lifecycle sequence', async () => {
  const child = spawn(electronBinary, ['.'], {
    cwd: projectRoot,
    env: {
      ...process.env,
      DESKLAB_LIFECYCLE_SMOKE: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  let stdout = ''
  let stderr = ''
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => { stdout += chunk })
  child.stderr.on('data', (chunk) => { stderr += chunk })

  const timeout = setTimeout(() => child.kill('SIGKILL'), 30_000)
  const exitCode = await new Promise((resolve) => child.once('close', resolve))
  clearTimeout(timeout)
  assert.equal(exitCode, 0, `Electron exited with ${exitCode}\n${stderr}`)

  const events = stdout.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line))
  const names = events.map(({ event }) => event)
  const expected = [
    'renderer-finish-load',
    'lifecycle-close-command-issued',
    'window-close-requested',
    'window-closed',
    'window-all-closed',
    'before-quit',
  ]
  for (const name of expected) assert.ok(names.includes(name), `missing ${name}\n${stdout}`)
  for (let index = 1; index < expected.length; index += 1) {
    assert.ok(names.indexOf(expected[index - 1]) < names.indexOf(expected[index]), `${expected[index - 1]} must precede ${expected[index]}\n${stdout}`)
  }
})
