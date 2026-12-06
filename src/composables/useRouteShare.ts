import { Capacitor } from '@capacitor/core'
import { toastController } from '@ionic/vue'
import type { RouteRef } from '@/types/map'
import { buildRouteLink } from '@/utils/routeLink'

async function toast(message: string): Promise<void> {
  const t = await toastController.create({ message, duration: 1800, position: 'bottom' })
  await t.present()
}

/**
 * Sharing a route as a link. Web only, for now.
 *
 * A link points at the web app, so on iOS and Android it would open the
 * browser, not the installed app, and the Share button is hidden there. To turn
 * it on natively later:
 *   1. Deep links to the web domain — universal links on iOS (an
 *      apple-app-site-association file on the site) and app links on Android
 *      (assetlinks.json) — plus an appUrlOpen listener from @capacitor/app that
 *      routes the incoming URL to /tabs/map with its query.
 *   2. @capacitor/share for the native share sheet. That is a new outbound
 *      action, which CLAUDE.md's "No network" rule requires a decision on.
 *
 * Nothing here makes a network call: the Web Share API hands the link to the
 * operating system, and the fallback writes it to the clipboard.
 */
export function useRouteShare() {
  const canShare = !Capacitor.isNativePlatform()

  async function share(route: RouteRef): Promise<void> {
    const base = new URL(import.meta.env.BASE_URL, window.location.origin).toString()
    const url = buildRouteLink(base, route)

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: route.name, url })
        return
      } catch (e) {
        // Closing the share sheet is a choice, not a failure.
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      await toast('Link copied')
    } catch {
      await toast('Could not copy the link')
    }
  }

  return { canShare, share }
}
