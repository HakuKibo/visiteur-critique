const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const { spawn, execFile } = require('child_process')
const outil = path.join(__dirname, '..', 'outil', 'jouer.js')

for (const mobile of [false, true]) {
  test(`joue une partie ${mobile ? 'au doigt' : 'au clavier et à la souris'}`, { timeout: 60000 }, async () => {
    const recus = []
    const serveur = http.createServer((q, r) => {
      recus.push(q.method)
      r.setHeader('content-type', 'text/html')
      r.end(fs.readFileSync(path.join(__dirname, 'jeu', 'index.html')))
    })
    await new Promise(r => serveur.listen(0, '127.0.0.1', r))
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'jeu-'))
    const jeu = spawn(process.execPath, [outil, 'ouvrir', `http://127.0.0.1:${serveur.address().port}`, dossier, ...(mobile ? ['--mobile'] : [])])
    const fini = new Promise(r => jeu.on('exit', r))
    const agir = (...a) => new Promise(r => execFile(process.execPath, [outil, dossier, ...a], (_, s) => r(JSON.parse(s))))
    try {
      await new Promise((ok, non) => { jeu.stdout.once('data', ok); jeu.stderr.once('data', d => non(new Error(String(d)))) })
      const { boutons } = (await agir('regarder')).resultat
      assert.ok(boutons[0].startsWith('Jouer'))
      assert.ok(!boutons.some(b => b.startsWith('Caché')), 'un bouton recouvert ne doit pas être listé')
      const clic = await agir('clic', 'Jouer')
      assert.ok(!clic.echec && fs.existsSync(clic.photo))
      assert.ok(clic.ennuis.some(e => e.startsWith('envoi bloqué : POST')))
      assert.ok(!recus.includes('POST'), 'rien ne doit partir vers le serveur')
      assert.ok(!(await agir('glisser', '150', '200', '200', '200')).echec)
      assert.ok((await agir('fluidite')).resultat.imagesParSeconde > 0)
      assert.ok(!(await agir('absence')).echec)
      if (!mobile) assert.ok((await agir('touche', 'KeyR')).ennuis.some(e => e.includes('plantage voulu')))
      assert.ok((await agir('clic', 'Bouton absent')).echec)
      assert.ok(!(await agir('hasard', '10')).echec)
      await agir('fermer')
      await fini
      assert.ok(!fs.existsSync(path.join(dossier, 'partie.json')))
    } finally { jeu.kill(); serveur.close(); fs.rmSync(dossier, { recursive: true, force: true }) }
  })
}
