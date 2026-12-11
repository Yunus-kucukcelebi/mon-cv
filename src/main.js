import '@fontsource-variable/inter'
import './style.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import QRCode from 'qrcode'
import createLucideElement from 'lucide/dist/esm/createElement.mjs'
import BriefcaseIcon from 'lucide/dist/esm/icons/briefcase-business.mjs'
import ChartIcon from 'lucide/dist/esm/icons/chart-no-axes-column-increasing.mjs'
import ClapperboardIcon from 'lucide/dist/esm/icons/clapperboard.mjs'
import GraduationCapIcon from 'lucide/dist/esm/icons/graduation-cap.mjs'
import LanguagesIcon from 'lucide/dist/esm/icons/languages.mjs'
import LinkIcon from 'lucide/dist/esm/icons/link.mjs'
import MailIcon from 'lucide/dist/esm/icons/mail.mjs'
import MoonIcon from 'lucide/dist/esm/icons/moon.mjs'
import PrinterIcon from 'lucide/dist/esm/icons/printer.mjs'
import SendIcon from 'lucide/dist/esm/icons/send.mjs'
import SunIcon from 'lucide/dist/esm/icons/sun.mjs'
import UserRoundIcon from 'lucide/dist/esm/icons/user-round.mjs'

const themeStorageKey = 'cv-theme'
let initialTheme = 'light'
try {
  initialTheme = window.localStorage.getItem(themeStorageKey) === 'dark' ? 'dark' : 'light'
} catch (error) {
  console.error('La préférence de thème ne peut pas être lue dans le stockage local.', error)
}
document.documentElement.dataset.theme = initialTheme

const app = document.querySelector('#app')
const dataBlock = document.querySelector('#cv-data')

if (!app || !dataBlock) {
  throw new Error('Les éléments nécessaires au rendu du CV sont introuvables.')
}

const cv = JSON.parse(dataBlock.textContent)
const { accessibility, header, navigation, sections } = cv
const sectionIcons = {
  profil: 'user-round',
  experiences: 'briefcase-business',
  formation: 'graduation-cap',
  competences: 'chart-no-axes-column-increasing',
  langues: 'languages',
  projets: 'clapperboard',
}
const lucideIcons = {
  'user-round': UserRoundIcon,
  'briefcase-business': BriefcaseIcon,
  'graduation-cap': GraduationCapIcon,
  'chart-no-axes-column-increasing': ChartIcon,
  languages: LanguagesIcon,
  clapperboard: ClapperboardIcon,
  mail: MailIcon,
  link: LinkIcon,
  printer: PrinterIcon,
  send: SendIcon,
  moon: MoonIcon,
  sun: SunIcon,
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function safePhotoData(value) {
  return typeof value === 'string'
    && value.length <= 1_000_000
    && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
    ? value
    : null
}

function iconPlaceholder(name, size = 5, classes = '') {
  return `<span class="inline-flex shrink-0 items-center justify-center ${classes}" data-lucide="${name}" data-lucide-size="${size}" aria-hidden="true"></span>`
}

function renderIcon(placeholder, name = placeholder.dataset.lucide) {
  const icon = lucideIcons[name]
  if (!icon) throw new Error(`L’icône Lucide "${name}" est introuvable.`)

  const sizeClass = placeholder.dataset.lucideSize === '4' ? 'size-4' : 'size-5'
  placeholder.dataset.lucide = name
  placeholder.replaceChildren(createLucideElement(icon, {
    class: sizeClass,
    'aria-hidden': 'true',
    focusable: 'false',
  }))
}

function sectionHeading(section) {
  const iconName = sectionIcons[section.id] ?? 'briefcase-business'
  return `
    <div class="mb-8">
      <p class="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-slate-600">${escapeHTML(section.eyebrow)}</p>
      <h2 id="${escapeHTML(section.id)}-title" class="flex items-start gap-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
        ${iconPlaceholder(iconName, 5, 'mt-0.5 size-10 rounded-full bg-sky-100 text-sky-700')}
        <span>${escapeHTML(section.title)}</span>
      </h2>
    </div>
  `
}

function renderExperience(item) {
  return `
    <article class="experience-card relative rounded-xl border border-l-4 border-sky-600 bg-white p-5 shadow-sm transition-all hover:shadow-md sm:p-6">
      <span class="experience-marker absolute -left-[2.4rem] top-6 size-3 rounded-full border-2 border-accent bg-white" aria-hidden="true"></span>
      <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h3 class="text-lg font-semibold text-slate-900">${escapeHTML(item.role)}</h3>
        <p class="shrink-0 text-sm font-medium text-primary">${escapeHTML(item.period)}</p>
      </div>
      <p class="mt-1 text-sm font-semibold text-slate-600">${escapeHTML(item.organization)}</p>
      <p class="mt-3 leading-7 text-slate-700">${escapeHTML(item.description)}</p>
    </article>
  `
}

function renderEducation(item) {
  return `
    <article class="rounded-xl border border-l-4 border-sky-600 bg-white p-5 shadow-sm transition-all hover:shadow-md sm:p-6">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <h3 class="text-base font-semibold leading-6 text-slate-900">${escapeHTML(item.degree)}</h3>
        <p class="shrink-0 text-sm font-medium text-primary">${escapeHTML(item.period)}</p>
      </div>
      <p class="mt-2 text-sm font-medium text-slate-600">${escapeHTML(item.institution)}</p>
      ${item.description ? `<p class="mt-3 text-sm leading-6 text-slate-700">${escapeHTML(item.description)}</p>` : ''}
    </article>
  `
}

function renderSkill(item) {
  const fill = item.level === 'Avancé' ? 82 : item.level === 'Confirmé' ? 66 : 50
  const toolPrefix = 'Outils numériques :'
  const isToolsItem = item.name.startsWith(toolPrefix)
  const skillName = isToolsItem ? 'Outils numériques' : item.name
  const tools = isToolsItem
    ? item.name.slice(toolPrefix.length).split(',').map((tool) => tool.trim()).filter(Boolean)
    : []

  return `
    <li class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h3 class="font-semibold leading-6 text-slate-900">${escapeHTML(skillName)}</h3>
        <span class="w-fit shrink-0 rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-sky-800">${escapeHTML(item.level)}</span>
      </div>
      ${tools.length
        ? `<ul class="mt-4 flex flex-wrap gap-2" aria-label="Outils numériques">${tools.map((tool) => `<li class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700">${escapeHTML(tool)}</li>`).join('')}</ul>`
        : `<div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div class="skill-fill h-full rounded-full bg-accent" data-skill-fill style="width: ${fill}%"></div></div>`}
    </li>
  `
}

function renderLanguage(item) {
  return `
    <li class="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <span class="rounded-full bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-800">${escapeHTML(item.name)}</span>
      <span class="text-right text-sm text-slate-600">${escapeHTML(item.level)}</span>
    </li>
  `
}

function renderProject(item) {
  return `
    <article class="rounded-xl border border-l-4 border-sky-600 bg-white p-5 shadow-sm transition-all hover:shadow-md sm:p-6">
      <p class="text-sm font-semibold text-primary">${escapeHTML(item.period)}</p>
      <h3 class="mt-2 text-lg font-bold text-slate-900">${escapeHTML(item.name)}</h3>
      <p class="mt-1 font-medium text-slate-600">${escapeHTML(item.role)}</p>
      <p class="mt-3 leading-7 text-slate-700">${escapeHTML(item.description)}</p>
    </article>
  `
}

const linkedinUrl = safeExternalUrl(header.linkedin)
const linkedin = linkedinUrl
  ? `<a class="header-linkedin inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" href="${escapeHTML(linkedinUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(accessibility.linkedin)}">${iconPlaceholder('link', 4)}${escapeHTML(header.linkedinLabel)}</a>`
  : ''
const photo = safePhotoData(cv.photo)
const initials = String(header.name ?? '')
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => [...part][0])
  .join('')
  .toLocaleUpperCase('fr-FR')
const avatarMarkup = photo
  ? `<img class="header-fade-up size-28 shrink-0 rounded-2xl border-4 border-white object-cover shadow-lg ring-1 ring-primary/10 sm:size-36" src="${photo}" alt="${escapeHTML(header.name)}" width="144" height="144" />`
  : `<div class="header-fade-up flex size-28 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-sky-50 to-white text-3xl font-bold tracking-wider text-primary shadow-lg ring-1 ring-primary/10 sm:size-36 sm:text-4xl" role="img" aria-label="${escapeHTML(header.name)}"><span aria-hidden="true">${escapeHTML(initials)}</span></div>`
const badgesMarkup = (Array.isArray(header.badges) ? header.badges : [])
  .map((badge, index) => {
    const badgeType = ['availability', 'location', 'languages'][index] ?? 'default'
    return `<li class="header-badge header-badge-${badgeType} rounded-full border px-3 py-1.5 text-sm font-semibold shadow-sm">${escapeHTML(badge)}</li>`
  })
  .join('')

app.innerHTML = `
  <a class="sr-only z-50 rounded-md bg-white px-4 py-3 text-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" href="#contenu">${escapeHTML(accessibility.skipToContent)}</a>
  <nav class="print:hidden fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur" aria-label="${escapeHTML(accessibility.navigation)}">
    <div class="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-6 md:flex-nowrap md:gap-1 md:px-4 lg:px-8">
      <a class="hidden shrink-0 text-xs font-bold text-slate-950 md:inline lg:text-sm" href="#top">${escapeHTML(header.name)}</a>
      <button id="navigation-toggle" class="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-primary hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:hidden" type="button" aria-controls="primary-navigation" aria-expanded="false" aria-label="${escapeHTML(accessibility.openNavigation)}">
        <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <ul id="primary-navigation" class="hidden w-full flex-col gap-1 border-t border-slate-200 pt-2 md:flex md:w-auto md:flex-1 md:flex-row md:flex-nowrap md:justify-center md:gap-0 md:border-0 md:pt-0">
        ${navigation.map((item) => `<li><a class="inline-flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:px-1 md:text-[11px] lg:px-2 lg:text-sm" href="#${escapeHTML(item.id)}">${escapeHTML(item.label)}</a></li>`).join('')}
      </ul>
      <button id="theme-toggle" class="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-primary transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" type="button" aria-label="Activer le mode sombre" aria-pressed="false" title="Activer le mode sombre">
        ${iconPlaceholder('moon', 4)}
      </button>
      <button class="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-2 text-xs font-semibold text-white transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-3 md:px-1.5 md:text-xs lg:px-4 lg:text-sm" type="button" aria-label="${escapeHTML(accessibility.print)}" onclick="window.print()">${iconPlaceholder('printer', 4)}${escapeHTML(accessibility.print)}</button>
    </div>
  </nav>

  <header id="top" class="scroll-mt-24 border-b border-slate-700 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 pt-24 text-white sm:pt-28">
    <div class="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
      <div class="flex min-w-0 flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
        ${avatarMarkup}
        <div class="min-w-0 max-w-4xl flex-1">
          <h1 class="header-fade-up break-words text-3xl font-bold tracking-tight text-white [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">${escapeHTML(header.name)}</h1>
          <p class="header-fade-up mt-4 max-w-3xl break-words text-xl font-semibold leading-8 text-slate-100 [overflow-wrap:anywhere] sm:text-2xl">${escapeHTML(header.title)}</p>
          <p class="header-fade-up mt-3 max-w-2xl break-words text-lg leading-8 text-slate-300 [overflow-wrap:anywhere]">${escapeHTML(header.intro)}</p>
          <ul class="header-fade-up mt-5 flex flex-wrap gap-2" aria-label="${escapeHTML(accessibility.headerBadges)}">
            ${badgesMarkup}
          </ul>
          <div class="header-fade-up mt-5 flex flex-wrap items-center gap-3 text-sm font-medium">
            <a class="header-email inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 break-all rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:bg-sky-500 dark:text-slate-950" href="mailto:${escapeHTML(header.email)}" aria-label="${escapeHTML(accessibility.email)}">${iconPlaceholder('mail', 4)}${escapeHTML(header.email)}</a>
            ${linkedin}
          </div>
        </div>
      </div>
    </div>
  </header>

  <main id="contenu" class="scroll-mt-24 mx-auto max-w-6xl space-y-8 px-4 py-10 sm:space-y-10 sm:px-6 sm:py-14 lg:px-8">
    <section id="${escapeHTML(sections.profile.id)}" class="cv-section section-default scroll-mt-24 max-w-4xl rounded-2xl bg-white p-6 shadow-sm sm:p-8" aria-labelledby="${escapeHTML(sections.profile.id)}-title">
      ${sectionHeading(sections.profile)}
      <p class="text-lg leading-8 text-slate-700">${escapeHTML(sections.profile.text)}</p>
    </section>

    <section id="${escapeHTML(sections.experience.id)}" class="cv-section section-soft scroll-mt-24 rounded-2xl bg-slate-50/80 p-6 sm:p-8" aria-labelledby="${escapeHTML(sections.experience.id)}-title">
      ${sectionHeading(sections.experience)}
      <div class="ml-3 space-y-5 border-l-2 border-accent/30 pl-6 sm:ml-4 sm:pl-8">${sections.experience.items.map(renderExperience).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.education.id)}" class="cv-section section-default scroll-mt-24 rounded-2xl bg-white p-6 sm:p-8" aria-labelledby="${escapeHTML(sections.education.id)}-title">
      ${sectionHeading(sections.education)}
      <div class="grid gap-4 md:grid-cols-2">${sections.education.items.map(renderEducation).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.skills.id)}" class="cv-section section-soft scroll-mt-24 rounded-2xl bg-slate-50/80 p-6 sm:p-8" aria-labelledby="${escapeHTML(sections.skills.id)}-title">
      ${sectionHeading(sections.skills)}
      <ul class="grid gap-4 md:grid-cols-2">${sections.skills.items.map(renderSkill).join('')}</ul>
    </section>

    <section id="${escapeHTML(sections.languages.id)}" class="cv-section section-default scroll-mt-24 rounded-2xl bg-white p-6 sm:p-8" aria-labelledby="${escapeHTML(sections.languages.id)}-title">
      ${sectionHeading(sections.languages)}
      <ul class="grid max-w-3xl gap-3 sm:grid-cols-2">${sections.languages.items.map(renderLanguage).join('')}</ul>
    </section>

    <section id="${escapeHTML(sections.projects.id)}" class="cv-section section-soft scroll-mt-24 rounded-2xl bg-slate-50/80 p-6 sm:p-8" aria-labelledby="${escapeHTML(sections.projects.id)}-title">
      ${sectionHeading(sections.projects)}
      <div class="grid gap-4 md:grid-cols-2">${sections.projects.items.map(renderProject).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.contact.id)}" class="contact-panel scroll-mt-24 rounded-2xl p-6 sm:p-10" aria-labelledby="${escapeHTML(sections.contact.id)}-title">
      <p class="contact-eyebrow mb-2 text-sm font-semibold uppercase tracking-[0.16em]">${escapeHTML(sections.contact.eyebrow)}</p>
      <h2 id="${escapeHTML(sections.contact.id)}-title" class="contact-title flex items-start gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
        ${iconPlaceholder('send', 5, 'mt-0.5 size-10 rounded-full bg-white/10 text-sky-200')}
        <span>${escapeHTML(sections.contact.title)}</span>
      </h2>
      <p class="contact-description mt-4 max-w-2xl leading-7">${escapeHTML(sections.contact.text)}</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a class="contact-email-button inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 break-all rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2" href="mailto:${escapeHTML(header.email)}" aria-label="${escapeHTML(accessibility.email)}">${iconPlaceholder('mail', 4)}${escapeHTML(header.email)}</a>
        ${linkedin ? `<span class="contact-link-secondary">${linkedin}</span>` : ''}
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-600">
    <p>${escapeHTML(cv.footer)}</p>
    <div id="cv-print-qr" class="cv-print-qr" role="group" aria-label="Code QR vers le CV en ligne">
      <canvas id="cv-qr-canvas" width="320" height="320" aria-label="Code QR menant vers le CV en ligne"></canvas>
      <div>
        <p class="font-semibold text-primary">CV en ligne</p>
        <p id="cv-qr-url" class="cv-qr-url"></p>
        <p id="cv-qr-status" class="cv-qr-status" aria-live="polite"></p>
      </div>
    </div>
  </footer>
`

app.querySelectorAll('[data-lucide]').forEach((placeholder) => {
  renderIcon(placeholder)
})

document.title = cv.documentTitle

const themeToggle = app.querySelector('#theme-toggle')
const themeColorMeta = document.querySelector('meta[name="theme-color"]')

function applyTheme(theme, persist = false) {
  const isDark = theme === 'dark'
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  themeToggle.setAttribute('aria-pressed', String(isDark))

  const nextThemeAction = isDark ? 'Activer le mode clair' : 'Activer le mode sombre'
  themeToggle.setAttribute('aria-label', nextThemeAction)
  themeToggle.title = nextThemeAction
  renderIcon(themeToggle.querySelector('[data-lucide]'), isDark ? 'sun' : 'moon')

  if (themeColorMeta) themeColorMeta.content = isDark ? '#0b1220' : '#f8fafc'
  if (persist) {
    try {
      window.localStorage.setItem(themeStorageKey, isDark ? 'dark' : 'light')
    } catch (error) {
      console.error('La préférence de thème ne peut pas être enregistrée dans le stockage local.', error)
    }
  }
}

applyTheme(initialTheme)
themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true)
})

async function renderPrintQrCode() {
  const canvas = app.querySelector('#cv-qr-canvas')
  const qrUrl = new URL(window.location.href)
  qrUrl.search = ''
  qrUrl.hash = ''

  try {
    await QRCode.toCanvas(canvas, qrUrl.href, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'Q',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
    app.querySelector('#cv-qr-url').textContent = qrUrl.href
  } catch (error) {
    app.querySelector('#cv-qr-status').textContent = 'QR code indisponible.'
    console.error('Le QR code du CV ne peut pas être généré.', error)
  }
}

renderPrintQrCode()

const navigationToggle = document.querySelector('#navigation-toggle')
const primaryNavigation = document.querySelector('#primary-navigation')

function closeNavigation(returnFocus = false) {
  navigationToggle.setAttribute('aria-expanded', 'false')
  navigationToggle.setAttribute('aria-label', accessibility.openNavigation)
  primaryNavigation.classList.add('hidden')
  primaryNavigation.classList.remove('flex')
  if (returnFocus) navigationToggle.focus()
}

navigationToggle.addEventListener('click', () => {
  const isExpanded = navigationToggle.getAttribute('aria-expanded') === 'true'
  navigationToggle.setAttribute('aria-expanded', String(!isExpanded))
  navigationToggle.setAttribute('aria-label', isExpanded ? accessibility.openNavigation : accessibility.closeNavigation)
  primaryNavigation.classList.toggle('hidden', isExpanded)
  primaryNavigation.classList.toggle('flex', !isExpanded)
})

primaryNavigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeNavigation()
})

navigationToggle.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigationToggle.getAttribute('aria-expanded') === 'true') {
    closeNavigation(true)
  }
})

primaryNavigation.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigationToggle.getAttribute('aria-expanded') === 'true') {
    closeNavigation(true)
  }
})

gsap.registerPlugin(ScrollTrigger)

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let animationContext

function setupAnimations() {
  animationContext?.revert()
  animationContext = undefined
  if (reducedMotion.matches) return

  animationContext = gsap.context(() => {
    gsap.fromTo(
      '.header-fade-up',
      { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 0.34, stagger: 0.035, ease: 'power2.out' },
    )

    gsap.utils.toArray('.experience-card').forEach((card) => {
      gsap.fromTo(
        card,
        { autoAlpha: 0, y: 10 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.34,
          ease: 'power2.out',
          overwrite: 'auto',
          scrollTrigger: { trigger: card, start: 'top 88%', once: true },
        },
      )
    })

    gsap.utils.toArray('[data-skill-fill]').forEach((fill) => {
      gsap.fromTo(
        fill,
        { scaleX: 0, transformOrigin: 'left center' },
        {
          scaleX: 1,
          duration: 0.38,
          ease: 'power1.out',
          overwrite: 'auto',
          scrollTrigger: { trigger: fill, start: 'top 90%', once: true },
        },
      )
    })
  })
}

setupAnimations()
reducedMotion.addEventListener('change', setupAnimations)
