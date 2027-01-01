#!/usr/bin/env node
// Joue à un jeu web, coup par coup, dans un navigateur qui reste ouvert.
//
//   node outil/jouer.js ouvrir <url> <dossier> [--mobile] [--envois]
//   node outil/jouer.js <dossier> <action> [valeurs...]
//
// Sans --envois, tout ce que le jeu veut enregistrer sur un serveur est bloqué et noté.
const fs = require('fs')
const http = require('http')
const path = require('path')
const { randomBytes } = require('crypto')

const ACTIONS = {
  regarder: 'prend une photo et liste les boutons à portée',
  clic: 'clic <x> <y>, ou clic <texte du bouton>',
  touche: 'touche <nom> [durée en ms], par exemple touche ArrowRight 500',
  ecrire: 'ecrire <texte> dans le champ actif',
  glisser: 'glisser <x1> <y1> <x2> <y2>',
  attendre: 'attendre <ms>',
  hasard: 'hasard [coups] : touches et clics au hasard, 40 par défaut',
  fluidite: 'mesure les images par seconde pendant 3 secondes',
  absence: 'change d\'onglet 3 secondes, puis revient',
  taille: 'taille <largeur> <hauteur>',
  recharger: 'recharge la page, pour voir si la partie est gardée',
  fermer: 'ferme le navigateur',
}
const TOUCHES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyP', 'KeyR']

function arreter(message) {
  console.error(message)
  process.exit(1)
}

const aide = () => arreter(`Usage :
  node outil/jouer.js ouvrir <url> <dossier> [--mobile] [--envois]
  node outil/jouer.js <dossier> <action> [valeurs...]

Actions :
${Object.entries(ACTIONS).map(([n, t]) => `  ${n.padEnd(10)} ${t}`).join('\n')}`)

// ---- Ouvrir la partie ----

async function ouvrir(adresse, dossier, options) {
  let url
  try { url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(adresse) ? adresse : `https://${adresse}`) } catch { arreter(`Adresse invalide : ${adresse}`) }
  if (!['http:', 'https:'].includes(url.protocol)) arreter('Seules les adresses http et https sont acceptées.')
  let chromium
  try { ({ chromium } = require('playwright')) } catch { arreter('Playwright manque. Lance : npm install && npx playwright install chromium') }

  fs.mkdirSync(dossier, { recursive: true })
  const navigateur = await chromium.launch({ args: ['--mute-audio'] })
  const contexte = await navigateur.newContext(options.mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR' }
    : { viewport: { width: 1280, height: 800 }, locale: 'fr-FR' })
  const ennuis = []
  const noter = e => { if (!ennuis.includes(e) && ennuis.length < 50) ennuis.push(e) }
  if (!options.envois) {
    await contexte.route('**/*', route => {
      const r = route.request()
      if (['GET', 'HEAD'].includes(r.method())) return route.continue()
      noter(`envoi bloqué : ${r.method()} ${r.url().split('?')[0]}`)
      return route.abort()
    })
  }
  const page = await contexte.newPage()
  page.on('pageerror', e => noter(`plantage : ${e.message.split('\n')[0]}`))
  page.on('console', m => m.type() === 'error' && noter(`console : ${m.text().slice(0, 200)}`))
  page.on('response', r => r.status() >= 400 && noter(`${r.status()} ${r.url().split('?')[0]}`))
  page.on('dialog', d => { noter(`fenêtre ${d.type()} : ${d.message().slice(0, 200)}`); d.accept().catch(() => {}) })
  page.on('websocket', s => noter(`connexion en direct : ${s.url().split('?')[0]}`))
  await page.goto(url.href, { waitUntil: 'load', timeout: 30000 })
  await page.waitForTimeout(1500)

  let numero = 0
  const photo = async nom => {
    const fichier = path.join(dossier, `${String(++numero).padStart(3, '0')}-${nom}.png`)
    await page.screenshot({ path: fichier })
    return fichier
  }
  const toucher = (x, y) => (options.mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))

  const faire = {
    regarder: () => page.evaluate(() => ({
      titre: document.title,
      boutons: [...document.querySelectorAll('button,a,[role=button],input,select')].map(e => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width && r.height && r.bottom > 0 && r.top < innerHeight)
        // Un bouton caché derrière une fenêtre n'est pas à portée du joueur.
        .filter(({ e, r }) => {
          const dessus = document.elementFromPoint(Math.min(r.x + r.width / 2, innerWidth - 1), Math.min(Math.max(r.y + r.height / 2, 0), innerHeight - 1))
          return dessus && (e.contains(dessus) || dessus.closest('label')?.control === e)
        })
        .map(({ e, r }) => `${(e.innerText || e.getAttribute('aria-label') || e.placeholder || e.tagName).trim().slice(0, 50)} (${Math.round(r.x + r.width / 2)}, ${Math.round(r.y + r.height / 2)})`).slice(0, 40),
      zonesDeJeu: [...document.querySelectorAll('canvas,iframe')].map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()} ${Math.round(r.width)}×${Math.round(r.height)} en (${Math.round(r.x)}, ${Math.round(r.y)})` }),
    })),
    async clic(...v) {
      if (v.length === 2 && v.every(n => n !== '' && Number.isFinite(Number(n)))) return toucher(Number(v[0]), Number(v[1]))
      const cible = page.getByRole('button', { name: v.join(' ') }).or(page.getByRole('link', { name: v.join(' ') })).or(page.getByText(v.join(' '), { exact: true })).first()
      return options.mobile ? cible.tap({ timeout: 3000 }) : cible.click({ timeout: 3000 })
    },
    touche: (nom, duree = 60) => page.keyboard.press(nom, { delay: Number(duree) }),
    ecrire: (...v) => page.keyboard.type(v.join(' ')),
    async glisser(...v) {
      const [x1, y1, x2, y2] = v.map(Number)
      if (!options.mobile) {
        await page.mouse.move(x1, y1)
        await page.mouse.down()
        await page.mouse.move(x2, y2, { steps: 12 })
        return page.mouse.up()
      }
      const doigt = await contexte.newCDPSession(page)
      const envoyer = (type, points) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: points })
      await envoyer('touchStart', [{ x: x1, y: y1 }])
      for (let i = 1; i <= 12; i++) await envoyer('touchMove', [{ x: x1 + (x2 - x1) * i / 12, y: y1 + (y2 - y1) * i / 12 }])
      await envoyer('touchEnd', [])
      await doigt.detach()
    },
    attendre: ms => page.waitForTimeout(Math.min(Number(ms) || 0, 30000)),
    async hasard(coups = 40) {
      const depart = page.url()
      const { width, height } = page.viewportSize()
      const total = Math.min(Number(coups) || 40, 300)
      for (let i = 0; i < total; i++) {
        if (!options.mobile && Math.random() < 0.6) await page.keyboard.press(TOUCHES[Math.floor(Math.random() * TOUCHES.length)], { delay: 30 })
        else await toucher(Math.random() * width, Math.random() * height)
        if (new URL(page.url()).origin !== new URL(depart).origin) {
          noter(`un clic au hasard fait quitter le jeu vers ${page.url().split('?')[0]}`)
          await page.goto(depart)
          return `arrêt après ${i + 1} coups`
        }
      }
      return `${total} coups`
    },
    fluidite: () => page.evaluate(() => new Promise(fini => {
      const temps = []
      const debut = performance.now()
      const image = t => { temps.push(t); t - debut < 3000 ? requestAnimationFrame(image) : conclure() }
      const conclure = () => {
        const ecarts = temps.slice(1).map((t, i) => t - temps[i])
        fini({ imagesParSeconde: Math.round(ecarts.length / 3), pireArretEnMs: Math.round(Math.max(...ecarts)), memoireMo: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) })
      }
      requestAnimationFrame(image)
    })),
    async absence() {
      const avant = await photo('avant-absence')
      // Le navigateur de test ne met pas l'onglet en veille : on envoie donc le signal nous-mêmes.
      const signaler = cache => page.evaluate(c => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => c })
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (c ? 'hidden' : 'visible') })
        document.dispatchEvent(new Event('visibilitychange'))
        window.dispatchEvent(new Event(c ? 'blur' : 'focus'))
      }, cache)
      await signaler(true)
      await page.waitForTimeout(3000)
      await signaler(false)
      return { avant, aComparer: 'la photo de cette action' }
    },
    taille: (l, h) => page.setViewportSize({ width: Number(l), height: Number(h) }),
    recharger: async () => { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500) },
  }

  // Les actions arrivent une par une, depuis cet ordinateur seulement et avec le bon mot de passe.
  const secret = randomBytes(16).toString('hex')
  const fiche = path.join(dossier, 'partie.json')
  let file = Promise.resolve()
  let veille
  const quitter = async () => {
    fs.rmSync(fiche, { force: true })
    await navigateur.close()
    process.exit(0)
  }
  const patienter = () => { clearTimeout(veille); veille = setTimeout(quitter, 15 * 60 * 1000) }
  const serveur = http.createServer((demande, reponse) => {
    if (demande.headers['x-secret'] !== secret) { reponse.writeHead(403); return reponse.end() }
    let corps = ''
    demande.on('data', d => { corps += d })
    demande.on('end', () => {
      file = file.then(async () => {
        patienter()
        const [action, ...valeurs] = JSON.parse(corps)
        const sortie = { action: [action, ...valeurs].join(' ') }
        if (action === 'fermer') {
          reponse.end(JSON.stringify({ ...sortie, ennuis }))
          return setTimeout(quitter, 100)
        }
        try {
          const resultat = await faire[action](...valeurs)
          if (resultat) sortie.resultat = resultat
          await page.waitForTimeout(250)
        } catch (e) { sortie.echec = e.message.split('\n')[0] }
        sortie.photo = await photo(action).catch(e => `impossible : ${e.message.split('\n')[0]}`)
        sortie.adresse = page.url()
        sortie.ennuis = ennuis
        reponse.end(JSON.stringify(sortie))
      }).catch(e => { reponse.writeHead(500); reponse.end(JSON.stringify({ echec: e.message })) })
    })
  })
  serveur.listen(0, '127.0.0.1', async () => {
    fs.writeFileSync(fiche, JSON.stringify({ port: serveur.address().port, secret }), { mode: 0o600 })
    patienter()
    console.log(JSON.stringify({ pret: true, dossier, photo: await photo('ouverture'), ennuis }, null, 2))
  })
  process.on('SIGINT', quitter)
  process.on('SIGTERM', quitter)
}

// ---- Envoyer une action ----

function envoyer(dossier, action, valeurs) {
  let partie
  try { partie = JSON.parse(fs.readFileSync(path.join(dossier, 'partie.json'), 'utf8')) } catch { arreter(`Aucune partie ouverte dans ${dossier}.`) }
  const demande = http.request({ host: '127.0.0.1', port: partie.port, method: 'POST', headers: { 'x-secret': partie.secret } }, reponse => {
    let corps = ''
    reponse.on('data', d => { corps += d })
    reponse.on('end', () => {
      const sortie = JSON.parse(corps || '{}')
      console.log(JSON.stringify(sortie, null, 2))
      if (sortie.echec) process.exitCode = 1
    })
  })
  demande.on('error', () => arreter('La partie ne répond plus. Rouvre-la.'))
  demande.end(JSON.stringify([action, ...valeurs]))
}

const args = process.argv.slice(2)
const drapeaux = args.filter(a => a.startsWith('--'))
const mots = args.filter(a => !a.startsWith('--'))
if (mots[0] === 'ouvrir' && mots.length === 3) {
  ouvrir(mots[1], mots[2], { mobile: drapeaux.includes('--mobile'), envois: drapeaux.includes('--envois') }).catch(e => arreter(/Executable doesn't exist/.test(e.message)
    ? 'Le navigateur de test manque. Lance : npx playwright install chromium'
    : `Ouverture impossible : ${e.message.split('\n')[0]}`))
} else if (mots.length >= 2 && Object.hasOwn(ACTIONS, mots[1])) {
  envoyer(mots[0], mots[1], mots.slice(2))
} else aide()
