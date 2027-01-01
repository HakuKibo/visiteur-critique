const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const lire = dossier => fs.readFileSync(path.join(__dirname, '..', dossier, 'skills', 'visiteur-critique', 'SKILL.md'), 'utf8')
const entete = texte => texte.replace(/\r\n/g, '\n').split('\n---\n')[0]

test('Codex et Claude Code voient le même nom et la même description', () => {
  assert.strictEqual(entete(lire('.agents')), entete(lire('.claude')))
})
