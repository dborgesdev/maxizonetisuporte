import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const sha = git('rev-parse', 'HEAD')

function verify() {
  if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain') || git('rev-parse', 'HEAD') !== sha) {
    throw new Error('O release exige a main limpa e sincronizada com origin/main.')
  }
}
verify()
const origin = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s+/)[0]
if (origin !== sha) throw new Error('A revisão local diverge de origin/main.')
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
for (const args of [['install', '--frozen-lockfile'], ['typecheck'], ['lint'], ['test'], ['build']]) {
  execFileSync(pnpm, args, { stdio: 'inherit', shell: process.platform === 'win32' })
}
verify()
const pluginDir = resolve('wordpress/maxizoneti-suporte')
for (const name of readdirSync(pluginDir).filter(file => file.endsWith('.php'))) {
  execFileSync('php', ['-l', resolve(pluginDir, name)], { stdio: 'inherit' })
}
const qa = process.env.FABRICA_QA_DIR
if (!qa) throw new Error('Defina FABRICA_QA_DIR para a auditoria obrigatória do artefato.')
const audit = [resolve(qa, 'dist/cli.js'), 'audit', '--project', process.cwd(), '--static-dir', 'dist', '--spa', '--config', 'qa.config.json']
execFileSync(process.execPath, [...audit, '--profile', 'release', '--production', '--route', '/', '--route', '/biblioteca'], { stdio: 'inherit' })
// A versão de avaliação da política tem noindex intencional.
execFileSync(process.execPath, [...audit, '--profile', 'completo', '--route', '/politica-de-privacidade'], { stdio: 'inherit' })
const { name: project, version } = JSON.parse(readFileSync('package.json'))
const output = resolve('release', version + '-' + sha.slice(0, 12))
mkdirSync(resolve('release'), { recursive: true })
const stage = mkdtempSync(resolve('release', '.stage-'))
const archives = [
  ['frontend.zip', 'dist', '.'],
  ['wordpress.zip', 'wordpress', 'maxizoneti-suporte'],
]
const hashes = {}
for (const [archive, parent, entry] of archives) {
  const target = resolve(stage, archive)
  execFileSync('tar', ['-a', '-c', '-f', target, '-C', parent, entry], { stdio: 'inherit' })
  hashes[archive] = createHash('sha256').update(readFileSync(target)).digest('hex')
}
writeFileSync(resolve(stage, 'release.json'), JSON.stringify({ project, version, sha, ref: 'origin/main', builtAt: new Date().toISOString(), clean: true, hashes }, null, 2) + '\n')
renameSync(stage, output)
console.log(output)
