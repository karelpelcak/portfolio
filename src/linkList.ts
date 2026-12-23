import { siInstagram, siItchdotio, siKick, siProducthunt, siTwitch, siX, siYoutube } from 'simple-icons'
import { links } from './content'
import type { Tech } from './world/tech'

/** Řádek na /link. glow = barvy, do kterých se přebarví pozadí: okraj a střed kruhů. */
export interface LinkRow extends Tech {
  handle: string
  href: string
  glow: [string, string]
}

/** Monogram KP, stejný jako ve favicon.svg */
const monogram =
  'M8 17h8.2v11.2L23 17h9.4l-8.6 13.6L32.2 47h-8.6l-5.3-9.9-2.1 3.3V47H8zM35.4 17h10.1a10.7 10.7 0 0 1 0 21.4h-1.9V47h-8.2zM45.5 23a4.7 4.7 0 0 0 0 9.4 4.7 4.7 0 0 0 0-9.4z'

export const linkRows: LinkRow[] = [
  { id: 'portfolio', name: 'Portfolio', handle: 'karelpelcak.eu', href: '/', color: '#1b4dff', path: monogram, view: [8, 8, 48], glow: ['#0b1e8a', '#2f6bff'] },
  { id: 'youtube', name: 'YouTube', handle: '@kpelcak', href: 'https://www.youtube.com/@kpelcak', color: '#ff0000', path: siYoutube.path, glow: ['#4a0008', '#f0202a'] },
  { id: 'twitch', name: 'Twitch', handle: 'karelpelcak', href: 'https://www.twitch.tv/karelpelcak', color: '#9146ff', path: siTwitch.path, glow: ['#25085c', '#9450ff'] },
  { id: 'kick', name: 'Kick', handle: 'karelpelcak', href: 'https://kick.com/karelpelcak', color: '#0b0e0f', ink: '#53fc19', path: siKick.path, glow: ['#032b0c', '#1c8f1a'] },
  { id: 'instagram', name: 'Instagram', handle: '@karelpelcak', href: links.instagram, color: '#e1306c', path: siInstagram.path, glow: ['#4b179e', '#e0452f'] },
  { id: 'x', name: 'X osobní', handle: '@KarelPelcak_', href: 'https://x.com/KarelPelcak_', color: '#0c0c0e', path: siX.path, glow: ['#0b0c12', '#565d70'] },
  { id: 'xdev', name: 'X programování', handle: '@kp_software_ai', href: 'https://x.com/kp_software_ai', color: '#f4f4f5', ink: '#0c0c0e', path: siX.path, glow: ['#06263f', '#1478b8'] },
  { id: 'linkedin', name: 'LinkedIn', handle: 'karel-pelcak', href: 'https://www.linkedin.com/in/karel-pelcak/', color: '#0a66c2', text: 'in', glow: ['#032348', '#0a72cf'] },
  { id: 'producthunt', name: 'Product Hunt', handle: '@karel_pelcak', href: 'https://www.producthunt.com/@karel_pelcak', color: '#da552f', path: siProducthunt.path, glow: ['#471306', '#da552f'] },
  { id: 'itch', name: 'itch.io', handle: 'KPGameHub', href: links.itch, color: '#fa5c5c', path: siItchdotio.path, glow: ['#430a24', '#e8485a'] },
]
