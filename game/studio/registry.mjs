import { readdirSync, readFileSync, existsSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'

const directory = resolve(import.meta.dirname, 'extensions')
const plugins = await Promise.all(
  readdirSync(directory)
    .filter((name) => /^[a-z][a-z0-9-]*\.mjs$/.test(name))
    .sort()
    .map(async (file) => ({ key: file.slice(0, -4), ...(await import('./extensions/' + file)) })),
)

// Only checked-in modules choose sources. The downloaded change file cannot provide a filesystem path.
export function extend(root, data, raw, fields, extensions = plugins) {
  const owners = new Map(fields.map((f) => [JSON.stringify([f.file, ...f.path.map(String)]), 'studio']))
  const ids = new Set(fields.map((f) => f.id))
  for (const { key, register } of extensions) {
    const config = (name) => {
      if (!/^[a-z][a-z0-9-]*$/.test(name)) throw Error('설정 이름 오류 ' + name)
      if (name === 'rules') return data.rules
      const path = resolve(root, 'config', name + '.json')
      if (!existsSync(path)) return null
      if (realpathSync(path) !== path) throw Error('설정 경로 오류 ' + name)
      const file = 'config:' + name
      raw[file] = readFileSync(path, 'utf8')
      return (data[file] = JSON.parse(raw[file]))
    }
    function number(
      file,
      path,
      group,
      label,
      min,
      max,
      { integer = true, identity = '', conditions = [] } = {},
    ) {
      if (file !== 'rules') file = 'config:' + file
      const value = path.reduce((x, k) => x?.[k], data[file])
      const owner = JSON.stringify([file, ...path.map(String)])
      if (owners.has(owner)) throw Error('원본 중복 ' + owner + ' · ' + owners.get(owner) + ' / ' + key)
      const id = [key, file, ...path, ...(identity ? [encodeURIComponent(identity)] : [])].join('/')
      if (
        ids.has(id) ||
        !Number.isFinite(value) ||
        value < min ||
        value > max ||
        (integer && !Number.isInteger(value))
      )
        throw Error('설정 확인 ' + id)
      owners.set(owner, key)
      ids.add(id)
      fields.push({
        id,
        file,
        path,
        group,
        label,
        value,
        type: 'number',
        min,
        max,
        integer,
        conditions,
        extension: key,
      })
      return id
    }
    register({ config, number })
  }
}
