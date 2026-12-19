interface ServerEmbedConfig {
  v: number
  watermark: boolean
}

declare global {
  interface Window { __CS3D_EMBED__?: ServerEmbedConfig }
}

/**
 * The watermark is on unless the developers Worker, which injects this config into /embed for a valid key on a
 * White Label plan, says otherwise. No URL parameter can turn it off.
 */
export const embedWatermark = (): boolean => window.__CS3D_EMBED__?.watermark !== false
