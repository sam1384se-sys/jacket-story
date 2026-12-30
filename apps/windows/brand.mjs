// Gives the program its own icon and name: node brand.mjs FILE.exe ICON.ico VERSION
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const [file, icon, version] = process.argv.slice(2)
const from = createRequire((process.env.RESEDIT || process.cwd()) + '/')
const { NtExecutable, NtExecutableResource, Data, Resource } = await import(pathToFileURL(from.resolve('resedit')))
const exe = NtExecutable.from(readFileSync(file), { ignoreCert: true })
const res = NtExecutableResource.from(exe)
const group = Resource.IconGroupEntry.fromEntries(res.entries)[0]
Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, Data.IconFile.from(readFileSync(icon)).icons.map((i) => i.data))
const info = Resource.VersionInfo.fromEntries(res.entries)[0]
const [a, b, c] = version.split('.').map(Number)
info.setFileVersion(a, b, c, 0)
info.setProductVersion(a, b, c, 0)
for (const lang of info.getAllLanguagesForStringValues())
  info.setStringValues(lang, { ProductName: 'Jacket or Run', FileDescription: 'Jacket or Run', InternalName: 'JacketOrRun', OriginalFilename: 'JacketOrRun.exe', CompanyName: '', LegalCopyright: '' })
info.outputToResourceEntries(res.entries)
res.outputResource(exe)
writeFileSync(file, Buffer.from(exe.generate()))
