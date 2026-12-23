import { builds, email, jobs, links, projects, stack } from './content'
import { linkRows } from './linkList'

export const site = 'https://karelpelcak.eu'
const summary =
  'Karel Pelčák je fullstack, AI, desktop a mobilní vývojář ze Zlína. Vyvíjí weby, mobilní a desktopové aplikace, AI nástroje a hry.'
const profiles = [links.github, ...linkRows.filter((l) => l.id !== 'portfolio').map((l) => l.href)]
const game = {
  name: 'The Endless Floor',
  text: 'Krátká hororová hra o výtahu, který se pořád vrací do 13. patra. Najdi, co se změnilo.',
  href: links.endlessFloor,
}

/** Strukturovaná data pro vyhledávače a AI: kdo to je, co umí a co má za sebou. */
export function jsonLd(page: 'index.html' | 'link.html', modified?: string) {
  const me = { '@id': `${site}/#karel` }
  const person = {
    '@type': 'Person',
    ...me,
    name: 'Karel Pelčák',
    alternateName: 'Karel Pelcak',
    url: `${site}/`,
    description: summary,
    jobTitle: 'Fullstack a AI vývojář',
    email: `mailto:${email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Zlín', addressCountry: 'CZ' },
    knowsAbout: [...new Set(stack.flatMap((s) => s.items.split(', ')))],
    sameAs: profiles,
  }
  const website = { '@type': 'WebSite', '@id': `${site}/#web`, url: `${site}/`, name: 'Karel Pelčák', inLanguage: 'cs', publisher: me }
  const isPartOf = { '@id': `${site}/#web` }

  if (page === 'link.html') {
    const url = `${site}/link`
    return {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', '@id': url, url, name: 'Odkazy – Karel Pelčák', inLanguage: 'cs', isPartOf, about: me, dateModified: modified },
        person,
        website,
      ],
    }
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfilePage', '@id': `${site}/#stranka`, url: `${site}/`, name: 'Karel Pelčák', inLanguage: 'cs', isPartOf, mainEntity: me, dateModified: modified },
      person,
      website,
      {
        '@type': 'ItemList',
        name: 'Projekty',
        itemListElement: [
          { '@type': 'VideoGame', name: game.name, description: game.text, url: game.href, author: me },
          ...projects.map((p) => ({
            '@type': p.href?.startsWith('https://github.com') ? 'SoftwareSourceCode' : 'CreativeWork',
            name: p.name,
            description: p.text,
            url: p.href,
            codeRepository: p.href?.startsWith('https://github.com') ? p.href : undefined,
            creativeWorkStatus: p.ended ? 'Ukončeno' : undefined,
            author: me,
          })),
        ].map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })),
      },
    ],
  }
}

/** Celý web jako prostý text pro jazykové modely (llmstxt.org). */
export function llms() {
  const list = (rows: string[]) => rows.map((r) => `- ${r}`).join('\n')
  return `# Karel Pelčák

> ${summary}

In English: Karel Pelčák (also written Karel Pelcak) is a full-stack, AI, desktop and mobile app developer from Zlín, Czech Republic.

- Web: ${site}/
- E-mail: ${email}
- Místo: Zlín, Česko

## Co vyvíjí

${list(builds.map((b) => `**${b.title}**: ${b.id === 'game' ? 'Godot, Unreal Engine, Blender, Odin a raylib.' : b.text}`))}

## Projekty

${list([`[${game.name}](${game.href}): ${game.text}`, ...projects.map((p) => `${p.href ? `[${p.name}](${p.href})` : p.name}: ${p.text}${p.ended ? ' Projekt je ukončený.' : ''}`)])}

## Praxe a vzdělání

${list([...jobs].reverse().map((j) => `${j.when}, ${j.role}, ${j.where}: ${j.text}`))}

## Technologie

${list(stack.map((s) => `${s.area}: ${s.items}`))}

## Odkazy

${list([`[GitHub](${links.github})`, ...linkRows.filter((l) => l.id !== 'portfolio').map((l) => `[${l.name}](${l.href}): ${l.handle}`), `[Všechny odkazy](${site}/link)`])}
`
}

export const robots = () => `User-agent: *
Allow: /

Sitemap: ${site}/sitemap.xml
`

export function sitemap(modified?: string) {
  const lastmod = modified ? `<lastmod>${modified}</lastmod>` : ''
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc>${lastmod}</url>
  <url><loc>${site}/link</loc>${lastmod}</url>
</urlset>
`
}
