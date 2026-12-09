import './style.css'
import AOS from 'aos'
import 'aos/dist/aos.css'

const app = document.querySelector('#app')
const dataBlock = document.querySelector('#cv-data')

if (!app || !dataBlock) {
  throw new Error('Les éléments nécessaires au rendu du CV sont introuvables.')
}

const cv = JSON.parse(dataBlock.textContent)
const { accessibility, header, navigation, sections } = cv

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

function sectionHeading(section) {
  return `
    <div class="mb-8">
      <p class="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">${escapeHTML(section.eyebrow)}</p>
      <h2 id="${escapeHTML(section.id)}-title" class="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">${escapeHTML(section.title)}</h2>
    </div>
  `
}

function renderExperience(item) {
  return `
    <article class="border-l-2 border-teal-700/25 py-1 pl-5 sm:pl-7">
      <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h3 class="text-lg font-semibold text-slate-900">${escapeHTML(item.role)}</h3>
        <p class="shrink-0 text-sm font-medium text-teal-800">${escapeHTML(item.period)}</p>
      </div>
      <p class="mt-1 text-sm font-semibold text-slate-600">${escapeHTML(item.organization)}</p>
      <p class="mt-3 leading-7 text-slate-700">${escapeHTML(item.description)}</p>
    </article>
  `
}

function renderEducation(item) {
  return `
    <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <h3 class="text-base font-semibold leading-6 text-slate-900">${escapeHTML(item.degree)}</h3>
        <p class="shrink-0 text-sm font-medium text-teal-800">${escapeHTML(item.period)}</p>
      </div>
      <p class="mt-2 text-sm font-medium text-slate-600">${escapeHTML(item.institution)}</p>
      ${item.description ? `<p class="mt-3 text-sm leading-6 text-slate-700">${escapeHTML(item.description)}</p>` : ''}
    </article>
  `
}

function renderSkill(item) {
  return `
    <li class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h3 class="font-semibold leading-6 text-slate-900">${escapeHTML(item.name)}</h3>
        <span class="w-fit shrink-0 rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-900">${escapeHTML(item.level)}</span>
      </div>
    </li>
  `
}

function renderLanguage(item) {
  return `
    <li class="flex items-center justify-between gap-4 border-b border-slate-200 py-4 last:border-b-0">
      <span class="font-semibold text-slate-900">${escapeHTML(item.name)}</span>
      <span class="text-right text-sm text-slate-600">${escapeHTML(item.level)}</span>
    </li>
  `
}

function renderProject(item) {
  return `
    <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <p class="text-sm font-semibold text-teal-800">${escapeHTML(item.period)}</p>
      <h3 class="mt-2 text-lg font-bold text-slate-900">${escapeHTML(item.name)}</h3>
      <p class="mt-1 font-medium text-slate-600">${escapeHTML(item.role)}</p>
      <p class="mt-3 leading-7 text-slate-700">${escapeHTML(item.description)}</p>
    </article>
  `
}

const linkedinUrl = safeExternalUrl(header.linkedin)
const linkedin = linkedinUrl
  ? `<a class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-teal-700 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" href="${escapeHTML(linkedinUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(accessibility.linkedin)}">${escapeHTML(header.linkedinLabel)}</a>`
  : ''
const photo = safePhotoData(header.photo)
const photoMarkup = photo
  ? `<img class="mx-auto size-32 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm sm:mx-0" src="${photo}" alt="${escapeHTML(header.name)}" width="128" height="128" />`
  : ''

app.innerHTML = `
  <a class="sr-only z-50 rounded-md bg-white px-4 py-3 text-slate-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" href="#contenu">${escapeHTML(accessibility.skipToContent)}</a>
  <nav class="print:hidden fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur" aria-label="${escapeHTML(accessibility.navigation)}">
    <div class="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
      <a class="hidden shrink-0 text-sm font-bold text-slate-950 lg:inline" href="#top">${escapeHTML(header.name)}</a>
      <button id="navigation-toggle" class="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 lg:hidden" type="button" aria-controls="primary-navigation" aria-expanded="false" aria-label="${escapeHTML(accessibility.openNavigation)}">
        <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <ul id="primary-navigation" class="hidden w-full flex-col gap-1 border-t border-slate-200 pt-2 lg:static lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:justify-center lg:gap-1 lg:border-0 lg:pt-0">
        ${navigation.map((item) => `<li><a class="inline-flex min-h-11 w-full items-center rounded-md px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 lg:w-auto" href="#${escapeHTML(item.id)}">${escapeHTML(item.label)}</a></li>`).join('')}
      </ul>
      <button class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-teal-800 px-3 text-sm font-semibold text-white transition hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:px-4" type="button" aria-label="${escapeHTML(accessibility.print)}" onclick="window.print()">${escapeHTML(accessibility.print)}</button>
    </div>
  </nav>

  <header id="top" class="scroll-mt-24 border-b border-slate-200 bg-white pt-24 sm:pt-28">
    <div class="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
      <div class="flex min-w-0 flex-col gap-7 sm:flex-row sm:items-start" data-aos="fade-up">
        ${photoMarkup}
        <div class="min-w-0 max-w-4xl">
        <p class="mb-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-900">
          <span class="size-2 rounded-full bg-teal-700" aria-hidden="true"></span>
          <span class="min-w-0 break-words">${escapeHTML(header.availability)}</span>
        </p>
        <h1 class="break-words text-3xl font-bold tracking-tight text-slate-950 [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">${escapeHTML(header.name)}</h1>
        <p class="mt-5 max-w-3xl break-words text-xl font-semibold leading-8 text-slate-700 [overflow-wrap:anywhere] sm:text-2xl">${escapeHTML(header.title)}</p>
        <p class="mt-4 max-w-2xl break-words text-lg leading-8 text-slate-600 [overflow-wrap:anywhere]">${escapeHTML(header.intro)}</p>
        <div class="mt-7 flex flex-wrap items-center gap-3 text-sm font-medium text-slate-600">
          <span class="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-100 px-4 py-2">
            <svg class="size-4 text-teal-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
            ${escapeHTML(header.location)}
          </span>
          <a class="inline-flex min-h-11 min-w-0 max-w-full items-center justify-center break-all rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" href="mailto:${escapeHTML(header.email)}" aria-label="${escapeHTML(accessibility.email)}">${escapeHTML(header.email)}</a>
          ${linkedin}
        </div>
        </div>
      </div>
    </div>
  </header>

  <main id="contenu" class="scroll-mt-24 mx-auto max-w-6xl space-y-16 px-4 py-12 sm:space-y-20 sm:px-6 sm:py-16 lg:px-8">
    <section id="${escapeHTML(sections.profile.id)}" class="scroll-mt-24 max-w-4xl" aria-labelledby="${escapeHTML(sections.profile.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.profile)}
      <p class="text-lg leading-8 text-slate-700">${escapeHTML(sections.profile.text)}</p>
    </section>

    <section id="${escapeHTML(sections.experience.id)}" class="scroll-mt-24" aria-labelledby="${escapeHTML(sections.experience.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.experience)}
      <div class="space-y-8">${sections.experience.items.map(renderExperience).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.education.id)}" class="scroll-mt-24" aria-labelledby="${escapeHTML(sections.education.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.education)}
      <div class="grid gap-4 md:grid-cols-2">${sections.education.items.map(renderEducation).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.skills.id)}" class="scroll-mt-24" aria-labelledby="${escapeHTML(sections.skills.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.skills)}
      <ul class="grid gap-4 md:grid-cols-2">${sections.skills.items.map(renderSkill).join('')}</ul>
    </section>

    <section id="${escapeHTML(sections.languages.id)}" class="scroll-mt-24" aria-labelledby="${escapeHTML(sections.languages.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.languages)}
      <ul class="max-w-3xl divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-5 shadow-sm sm:px-6">${sections.languages.items.map(renderLanguage).join('')}</ul>
    </section>

    <section id="${escapeHTML(sections.projects.id)}" class="scroll-mt-24" aria-labelledby="${escapeHTML(sections.projects.id)}-title" data-aos="fade-up">
      ${sectionHeading(sections.projects)}
      <div class="grid gap-4 md:grid-cols-2">${sections.projects.items.map(renderProject).join('')}</div>
    </section>

    <section id="${escapeHTML(sections.contact.id)}" class="scroll-mt-24 rounded-2xl bg-slate-900 p-6 text-white sm:p-10" aria-labelledby="${escapeHTML(sections.contact.id)}-title" data-aos="fade-up">
      <p class="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-teal-300">${escapeHTML(sections.contact.eyebrow)}</p>
      <h2 id="${escapeHTML(sections.contact.id)}-title" class="text-2xl font-bold tracking-tight sm:text-3xl">${escapeHTML(sections.contact.title)}</h2>
      <p class="mt-4 max-w-2xl leading-7 text-slate-200">${escapeHTML(sections.contact.text)}</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a class="inline-flex min-h-11 min-w-0 max-w-full items-center justify-center break-all rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" href="mailto:${escapeHTML(header.email)}" aria-label="${escapeHTML(accessibility.email)}">${escapeHTML(header.email)}</a>
        ${linkedin ? `<span class="[&_a]:border-slate-500 [&_a]:text-white [&_a]:hover:border-teal-300 [&_a]:hover:text-teal-200 [&_a]:focus-visible:outline-white">${linkedin}</span>` : ''}
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-600">
    <p>${escapeHTML(cv.footer)}</p>
  </footer>
`

document.title = cv.documentTitle

AOS.init({
  duration: 650,
  once: true,
  offset: 40,
  disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
})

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
