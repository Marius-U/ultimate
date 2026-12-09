import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { fauxServer, removeTemp, temp, until } from './helpers.ts'

const homes: string[] = []
const servers: Awaited<ReturnType<typeof fauxServer>>[] = []
afterAll(async () => {
  const closing = servers.splice(0)
  const taken = homes.splice(0)
  await Promise.all(closing.map((server) => server.close()))
  for (const home of taken) await removeTemp(home)
})

const extension = (name: string, parameters: string) => `
import { defineExtension, defineTool } from '@earendil-works/pi-durable'
import { str } from '@earendil-works/pi-schema'
export default (host) => {
  const ${name} = defineTool({
    name: '${name}',
    description: 'A tool whose parameters is not an object schema',
    parameters: ${parameters},
    execute: async () => ({ output: [{ type: 'text', text: 'ran' }] }),
  })
  const fine = defineTool({
    name: 'fine',
    description: 'A tool whose parameters is an object schema',
    parameters: { type: 'object', properties: { text: str() } },
    execute: async () => ({ output: [{ type: 'text', text: 'ran' }] }),
  })
  return defineExtension({ name: 'bad-parameters', tools: [${name}, fine] })
}`

it('refuses an extension whose tool parameters is not a JSON Schema object schema, naming the tools', async () => {
  const home = await temp()
  homes.push(home)
  const projectRoot = join(home, 'project')
  await mkdir(projectRoot)
  const server = await fauxServer({
    ultimateRoot: resolve('.'),
    projectRoot,
    userHome: home,
    home: join(home, 'state'),
  })
  servers.push(server)
  const folder = join(projectRoot, '.ultimate/extensions/bad-parameters')
  const info = () => server.extensions.info().find((e) => e.name === 'bad-parameters')
  const error = () => info()?.server?.error ?? ''
  const stamp = () => `${info()?.server?.loadedAt ?? ''}|${error()}`
  const settle = async (previous: string) => {
    await until(() => info()?.server !== undefined && stamp() !== previous)
    return stamp()
  }
  await mkdir(folder, { recursive: true })
  const write = (name: string, parameters: string) =>
    writeFile(join(folder, 'server.ts'), extension(name, parameters)).then(() =>
      server.vite.watcher.emit('change', join(folder, 'server.ts')),
    )

  await write('broken', 'undefined')
  let loaded = await settle('none|')
  expect(error()).toContain('tool parameters must be a JSON Schema object schema: broken')

  await write('broken2', '{ text: str(), kind: { type: "string" } }')
  loaded = await settle(loaded)
  expect(error()).toContain('tool parameters must be a JSON Schema object schema: broken2')

  await write('fine2', '{ type: "object", properties: { text: str() } }')
  loaded = await settle(loaded)
  expect(error()).toBe('')

  await write('fine3', '{ anyOf: [{ type: "object" }, { type: "object" }] }')
  await settle(loaded)
  expect(error()).toBe('')
})
