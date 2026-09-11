/**
 * Every user-visible instance of the product name reads from here.
 *
 * The name is still open — design/NAMING.md documents that "Mat Notes" collides
 * with a live App Store listing and proposes alternatives. Keeping it in one
 * constant means renaming is this file plus capacitor.config.ts, not a grep
 * across every view.
 */
export const APP_NAME = 'Mat Notes'

export const APP_TAGLINE = 'Technique & drill reference'

export const APP_VERSION = '1.0.0'

/** The one outbound link in the app. Opened in the system browser. */
export const SUPPORT_URL = 'https://buymeacoffee.com'
