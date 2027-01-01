#!/usr/bin/env node
// Vérifie que tout est installé, sans rien modifier.
// Usage : npm run verifier
const NODE_MINIMUM = 22

async function principal() {
  let complet = true
  const noter = (nom, ok, aide) => {
    console.log(ok ? `ok      ${nom}` : `manque  ${nom} : ${aide}`)
    if (!ok) complet = false
  }

  const version = Number(process.versions.node.split('.')[0])
  noter(`Node.js ${process.versions.node}`, version >= NODE_MINIMUM, `il faut la version ${NODE_MINIMUM} ou plus`)

  let chromium
  try {
    ({ chromium } = require('playwright'))
  } catch { /* signalé juste après */ }
  noter('Playwright', !!chromium, 'lance npm install')

  if (chromium) {
    let erreur
    try {
      const navigateur = await chromium.launch()
      const page = await navigateur.newPage()
      await page.setContent('<h1>ok</h1>')
      await page.screenshot()
      await navigateur.close()
    } catch (e) {
      erreur = /Executable doesn't exist/.test(e.message)
        ? 'lance npx playwright install chromium'
        : e.message.split('\n')[0]
    }
    noter('Navigateur de test', !erreur, erreur)
  }

  console.log(complet ? 'Tout est prêt.' : 'Il reste quelque chose à installer.')
  process.exitCode = complet ? 0 : 1
}

principal()
