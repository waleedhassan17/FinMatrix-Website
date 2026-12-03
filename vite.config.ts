import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

import {
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE,
  COMPANY_WEBSITE,
  PRODUCT_SITE,
} from './src/features/landing/constants.ts'

/**
 * The JSON-LD in index.html, built from src/features/landing/constants.ts so
 * the company's name, email and phone exist in one place only. Cron
 * Technologies is the Organization; FinMatrix is its SoftwareApplication.
 * Deliberately minimal: no address, no person, no ratings or offers.
 */
function seoJsonLd(): Plugin {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${PRODUCT_SITE}/#organization`,
        name: COMPANY_NAME,
        url: COMPANY_WEBSITE,
        logo: `${PRODUCT_SITE}/apple-touch-icon.png`,
        email: COMPANY_EMAIL,
        telephone: COMPANY_PHONE,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            email: COMPANY_EMAIL,
            telephone: COMPANY_PHONE,
            availableLanguage: ['en'],
          },
        ],
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${PRODUCT_SITE}/#software`,
        name: 'FinMatrix',
        url: `${PRODUCT_SITE}/`,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Enterprise Resource Planning',
        operatingSystem: 'Web, Android',
        publisher: { '@id': `${PRODUCT_SITE}/#organization` },
        description:
          'Inventory, purchasing, deliveries and accounting on one double-entry ledger.',
      },
    ],
  }
  const tag = `<script type="application/ld+json">\n${JSON.stringify(graph, null, 2)}\n    </script>`
  return {
    name: 'finmatrix-seo-json-ld',
    transformIndexHtml(html) {
      return html.replace('<!--JSON-LD-->', tag)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seoJsonLd()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // 5173 is already on the API's CORS allow-list — see the plan's finding 7.
    port: 5173,
  },
})
