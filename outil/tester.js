#!/usr/bin/env node
// Un visiteur pénible : il regarde, clique partout, remplit n'importe quoi.
// Rien n'est envoyé au site : les envois sont bloqués et notés.
// Usage : node outil/tester.js <url> <dossier-de-sortie>
const fs = require('fs')
const path = require('path')

const [, , adresse, sortie] = process.argv
const MAX_ECRANS = 10
const MAX_CLICS = 12
const MAX_FORMULAIRES = 3
const MAX_PAGES = 15
// Un simple clic ou une simple visite peut avoir un effet réel : on n'y touche pas.
const DANGEREUX = /log-?out|sign-?out|d[ée]connexion|d[ée]connecter|delete|supprimer|remove|unsubscribe|d[ée]sabonn|r[ée]silier|payer|acheter|commander|checkout|buy|pay\b/i

function arreter(message) {
  console.error(message)
  process.exit(1)
}

if (!adresse || !sortie) arreter('Usage : node outil/tester.js <url> <dossier-de-sortie>')

let url
try {
  url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(adresse) ? adresse : `https://${adresse}`)
} catch {
  arreter(`Adresse invalide : ${adresse}`)
}
if (!['http:', 'https:'].includes(url.protocol)) arreter('Seules les adresses http et https sont acceptées.')

let chromium
try {
  ({ chromium } = require('playwright'))
} catch {
  arreter('Playwright manque. Lance : npm install && npx playwright install chromium')
}

const appareils = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
}

// ---- Ce que le visiteur voit ----

async function defiler(page, nom, ecran, photo) {
  let n = 1
  for (; n <= MAX_ECRANS; n++) {
    const avant = await page.evaluate(() => window.scrollY)
    await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), avant + Math.round(ecran * 0.85))
    await page.waitForTimeout(800)
    if (await page.evaluate(() => window.scrollY) <= avant) return { ecrans: n, complet: true }
    await photo(`${nom}-${String(n).padStart(2, '0')}`)
  }
  return { ecrans: n, complet: false }
}

function relever() {
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 }
  const texte = e => (e.innerText || e.getAttribute('aria-label') || e.title || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 100)
  const tous = s => [...document.querySelectorAll(s)].filter(visible)
  const petits = new Map()
  for (const e of tous('body *')) {
    const propre = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    const taille = parseFloat(getComputedStyle(e).fontSize)
    if (propre && taille < 12) petits.set(texte(e), taille)
  }
  return {
    titre: document.title,
    description: document.querySelector('meta[name=description]')?.content ?? null,
    langue: document.documentElement.lang || null,
    debordeEnLargeur: document.documentElement.scrollWidth > window.innerWidth,
    titres: tous('h1,h2,h3').map(e => `${e.tagName} ${texte(e)}`),
    liens: tous('a[href]').map(e => ({ texte: texte(e), lien: e.href })),
    actionsSansNom: tous('a[href],button').filter(e => !texte(e) && !e.querySelector('img[alt]:not([alt=""])')).map(e => e.outerHTML.slice(0, 120)),
    ciblesTropPetites: tous('button,[role=button],nav a').map(e => ({ texte: texte(e), r: e.getBoundingClientRect() })).filter(x => x.r.width < 24 || x.r.height < 24).map(x => `${x.texte} (${Math.round(x.r.width)}×${Math.round(x.r.height)})`),
    textesSousDouzePixels: [...petits].slice(0, 25).map(([t, p]) => `${p}px ${t}`),
    imagesSansAlt: tous('img:not([alt])').map(e => e.src),
    imagesCassees: tous('img').filter(e => e.complete && !e.naturalWidth).map(e => e.src),
    champsSansEtiquette: tous('input:not([type=hidden]),textarea,select').filter(e => !e.labels?.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.name || e.placeholder || e.type),
    texte: document.body.innerText.slice(0, 20000),
  }
}

// ---- Il clique partout ----

async function cliquer(page, nom, photo) {
  const boutons = page.locator('button:visible, [role=button]:visible, summary:visible')
  const total = await boutons.count()
  const resultats = []
  for (let i = 0; i < Math.min(total, MAX_CLICS); i++) {
    const bouton = boutons.nth(i)
    const info = await bouton.evaluate(e => ({
      texte: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      envoi: !!e.form && e.type === 'submit',
    })).catch(() => null)
    if (!info || info.envoi) continue
    if (DANGEREUX.test(info.texte)) { resultats.push({ bouton: info.texte, effet: 'non cliqué, action risquée' }); continue }
    const etat = () => page.evaluate(() => location.href + document.body.innerHTML.length + document.body.className + [...document.querySelectorAll('[aria-expanded],[open],dialog')].map(e => e.outerHTML.slice(0, 200)).join())
    const avant = await etat()
    const depart = page.url()
    try {
      await bouton.click({ timeout: 2500 })
      await page.waitForTimeout(700)
      const change = (await etat()) !== avant
      const image = `${nom}-clic-${String(i + 1).padStart(2, '0')}`
      await photo(image)
      resultats.push({ bouton: info.texte, effet: change ? 'la page réagit' : 'aucun changement détecté, à vérifier sur la capture', image: `${image}.png` })
    } catch (e) {
      resultats.push({ bouton: info.texte, effet: `clic impossible : ${e.message.split('\n')[0]}`, cause: e.message.match(/<.*intercepts pointer events/)?.[0]?.slice(0, 160) })
    }
    if (page.url() !== depart) break
    // On referme ce qui vient de s'ouvrir : d'abord Échap, sinon un second clic.
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    const dernier = resultats[resultats.length - 1]
    if (dernier.effet === 'la page réagit' && (await etat()) !== avant) {
      await bouton.click({ timeout: 1500 }).catch(() => { dernier.fermeture = 'ne se referme ni avec Échap ni avec un second clic' })
      dernier.fermeture ??= 'Échap ne suffit pas, il faut recliquer'
      await page.waitForTimeout(700)
    }
  }
  return { total, resultats }
}

// ---- Il remplit n'importe quoi ----

const absurde = { email: 'pas-un-email', tel: 'abc', number: '-999999', url: 'nulle part', date: '0001-01-01', autre: '👻 <b>test</b> \'"' }
const passable = { email: 'visiteur@example.com', tel: '0000000000', number: '1', url: 'https://example.com', date: '2030-01-01', autre: 'x'.repeat(3000) }

async function remplir(formulaire, valeurs) {
  const champs = formulaire.locator('input:visible:not([type=hidden]):not([type=file]):not([type=submit]), textarea:visible, select:visible')
  for (let i = 0; i < await champs.count(); i++) {
    const champ = champs.nth(i)
    // Un champ sorti de l'écran est un piège à robots : un humain ne le remplit pas.
    const boite = await champ.boundingBox()
    if (!boite || boite.x + boite.width < 0 || boite.width < 8) continue
    const type = await champ.evaluate(e => (e.tagName === 'SELECT' ? 'select' : e.type))
    try {
      if (type === 'select') await champ.selectOption({ index: 1 }, { timeout: 1500 })
      else if (type === 'checkbox' || type === 'radio') await champ.check({ timeout: 1500 })
      else await champ.fill(valeurs[type] ?? valeurs.autre, { timeout: 1500 })
    } catch { /* champ verrouillé : le refus se voit sur la capture */ }
  }
}

async function malmenerFormulaires(page, nom, photo, reseau) {
  const formulaires = page.locator('form:visible')
  const resultats = []
  for (let i = 0; i < Math.min(await formulaires.count(), MAX_FORMULAIRES); i++) {
    const formulaire = formulaires.nth(i)
    const envoi = formulaire.locator('button:visible:not([type=button]):not([type=reset]), input[type=submit]:visible').first()
    if (!await envoi.count()) { resultats.push({ formulaire: i + 1, note: "pas de bouton d'envoi" }); continue }
    for (const [essai, valeurs] of [['vide', null], ['absurde', absurde], ['très long, double clic', passable]]) {
      reseau.bloques = []
      if (valeurs) await remplir(formulaire, valeurs)
      let clic = 'ok'
      try {
        if (essai.includes('double')) await envoi.dblclick({ timeout: 2500 })
        else await envoi.click({ timeout: 2500 })
      } catch (e) { clic = e.message.split('\n')[0] }
      await page.waitForTimeout(900)
      const refus = await formulaire.evaluate(f => [...f.elements].filter(e => e.willValidate && !e.validity.valid).map(e => `${e.name || e.id || e.placeholder} : ${e.validationMessage}`)).catch(() => [])
      const image = `${nom}-formulaire${i + 1}-${essai.split(/[ ,]/)[0].replace('è', 'e')}`
      await photo(image)
      resultats.push({ formulaire: i + 1, essai, clic, refusDuNavigateur: refus, envoisBloques: [...reseau.bloques], image: `${image}.png` })
    }
  }
  return resultats
}

// ---- Il se trompe d'adresse, puis parcourt tout le site ----

const decoder = t => t.replace(/<[^>]+>/g, ' ').replace(/&#x([\da-f]+);/gi, (_, c) => String.fromCodePoint(parseInt(c, 16))).replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(c)).replace(/&quot;/g, '"').replace(/&(nbsp|#160);/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

function liensInternes(liens, origine) {
  const propres = liens.map(l => { try { const u = new URL(l); u.hash = ''; u.search = ''; return u.href } catch { return null } })
  return [...new Set(propres)].filter(l => l?.startsWith(`${origine}/`) && !DANGEREUX.test(l) && !/\.(?!html?$)[a-z\d]{2,5}$/i.test(new URL(l).pathname))
}

async function parcourir(contexte, depart, liensAccueil) {
  const origine = new URL(depart).origin
  const attendre = () => new Promise(r => setTimeout(r, 600))
  const pages = []
  const bilan = { pages }
  const visiter = async lien => {
    try {
      const r = await contexte.request.get(lien, { timeout: 15000 })
      if (r.status() === 429) bilan.arret = 'le site refuse les visites trop rapprochées (429) : plan incomplet'
      return r
    } catch (e) {
      pages.push({ lien, statut: `échec : ${e.message.split('\n')[0]}` })
    }
  }
  bilan.pageInexistante = (await visiter(`${origine}/page-qui-nexiste-pas`))?.status() ?? null

  const vers = liensInternes(liensAccueil, origine)
  const vus = new Set([new URL('.', depart).href, ...liensInternes([depart], origine), `${origine}/`])
  pages.push({ lien: depart, statut: 200, vers })
  const file = vers.filter(l => !vus.has(l) && vus.add(l))
  while (file.length && pages.length < MAX_PAGES && !bilan.arret) {
    await attendre()
    const lien = file.shift()
    const r = await visiter(lien)
    if (!r) continue
    const fiche = { lien, statut: r.status() }
    pages.push(fiche)
    if (!r.ok() || !/html/.test(r.headers()['content-type'] ?? '')) continue
    const html = await r.text()
    fiche.titre = decoder(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '')
    fiche.h1 = decoder(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '') || null
    fiche.vers = liensInternes([...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map(m => { try { return new URL(decoder(m[1]), r.url()).href } catch { return '' } }), origine)
    file.push(...fiche.vers.filter(l => !vus.has(l) && vus.add(l)))
  }
  bilan.pagesNonVisitees = file
  return bilan
}

// ---- La visite ----

async function visiter(navigateur, nom, options) {
  const contexte = await navigateur.newContext({ ...options, locale: 'fr-FR', serviceWorkers: 'block' })
  const reseau = { toutBloquer: false, bloques: [] }
  await contexte.route('**/*', route => {
    const r = route.request()
    if (!reseau.toutBloquer && ['GET', 'HEAD'].includes(r.method())) return route.continue()
    reseau.bloques.push(`${r.method()} ${r.url().split('?')[0]}`)
    return route.abort()
  })
  const page = await contexte.newPage()
  const erreurs = new Set()
  page.on('dialog', d => d.dismiss().catch(() => {}))
  page.on('response', r => r.status() >= 400 && erreurs.add(`${r.status()} ${r.url()}`))
  page.on('requestfailed', r => r.failure()?.errorText !== 'net::ERR_FAILED' && erreurs.add(`${r.failure()?.errorText} ${r.url()}`))
  page.on('pageerror', e => erreurs.add(`script : ${e.message}`))
  const photo = n => page.screenshot({ path: path.join(sortie, `${n}.png`) })

  const reponse = await page.goto(url.href, { waitUntil: 'load', timeout: 30000 })
  const statut = reponse?.status() ?? null
  await page.waitForTimeout(2000)
  await photo(`${nom}-ecran1`)
  const resultat = { statut, adresse: page.url() }
  if (statut < 400) {
    Object.assign(resultat, await defiler(page, nom, options.viewport.height, photo), await page.evaluate(relever))
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    resultat.clics = await cliquer(page, nom, photo)
    if (page.url() === resultat.adresse) {
      reseau.toutBloquer = true
      resultat.formulaires = await malmenerFormulaires(page, nom, photo, reseau)
    } else {
      resultat.formulaires = 'non testés : un clic a changé de page'
    }
    if (nom === 'desktop') resultat.plan = await parcourir(contexte, resultat.adresse, resultat.liens.map(l => l.lien))
  }
  resultat.erreurs = [...erreurs]
  await contexte.close()
  return resultat
}

async function principal() {
  fs.mkdirSync(sortie, { recursive: true })
  const navigateur = await chromium.launch()
  try {
    const noms = Object.keys(appareils)
    const resultats = await Promise.all(noms.map(n => visiter(navigateur, n, appareils[n])))
    const releve = Object.fromEntries(noms.map((n, i) => [n, resultats[i]]))
    fs.writeFileSync(path.join(sortie, 'releve.json'), JSON.stringify(releve, null, 2))
    for (const n of noms) {
      const r = releve[n]
      console.log(`${n} : statut ${r.statut}, ${r.ecrans ?? 1} écran(s)${r.complet === false ? ', page coupée' : ''}, ${r.clics?.resultats.length ?? 0} bouton(s) essayé(s), ${Array.isArray(r.formulaires) ? r.formulaires.length : 0} essai(s) de formulaire, ${r.erreurs.length} erreur(s)`)
    }
    if (resultats.some(r => !r.statut || r.statut >= 400)) process.exitCode = 1
  } finally {
    await navigateur.close()
  }
}

principal().catch(e => arreter(/Executable doesn't exist/.test(e.message)
  ? 'Le navigateur de test manque. Lance : npx playwright install chromium'
  : `Visite impossible : ${e.message.split('\n')[0]}`))
