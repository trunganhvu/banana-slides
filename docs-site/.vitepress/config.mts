import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type DefaultTheme, type HeadConfig } from 'vitepress'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_ROOT = path.resolve(__dirname, '..')
const HOSTNAME = 'https://docs.bananaslides.app'
const ADSENSE_CLIENT = 'ca-pub-6502646030432677'

const enSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    items: [
      { text: 'Banana Slides', link: '/' },
      { text: 'Quick Start', link: '/quickstart' },
      { text: 'vs Gamma AI, Canva & Tome', link: '/comparison' },
      { text: 'Cloud Deployment', link: '/deployment' },
      { text: 'Configuration', link: '/configuration' },
      { text: 'Desktop App', link: '/features/desktop' },
    ],
  },
  {
    text: 'Creation Flow',
    items: [
      { text: 'Creating a Presentation', link: '/features/creation' },
      { text: 'Edit the Outline', link: '/features/outline' },
      { text: 'Write Descriptions', link: '/features/descriptions' },
      { text: 'Per-Page Templates', link: '/features/templates' },
      { text: 'Generate & Refine Images', link: '/features/images' },
    ],
  },
  {
    text: 'Materials & Export',
    items: [
      { text: 'Materials & Files', link: '/features/materials' },
      { text: 'Export Options', link: '/features/export' },
      { text: 'Import & Export Format', link: '/features/import-export' },
    ],
  },
  {
    text: 'Developer',
    items: [
      { text: 'npm CLI & AI Skills (banana-slides-cli)', link: '/npm-cli' },
      { text: 'Backend CLI Tool (banana-cli)', link: '/cli' },
    ],
  },
  {
    text: 'More',
    items: [
      { text: 'Manage Projects', link: '/history' },
      { text: 'Features Overview', link: '/features/overview' },
      { text: 'FAQ', link: '/faq' },
    ],
  },
]

const viSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Bắt đầu',
    items: [
      { text: 'Banana Slides', link: '/vi/' },
      { text: 'Bắt đầu nhanh', link: '/vi/quickstart' },
      { text: 'So sánh với Gamma AI, Canva & Tome', link: '/vi/comparison' },
      { text: 'Triển khai Cloud (Cloudflare + Supabase)', link: '/vi/deployment' },
      { text: 'Cấu hình', link: '/vi/configuration' },
      { text: 'Ứng dụng Desktop', link: '/vi/features/desktop' },
    ],
  },
  {
    text: 'Quy trình tạo slide',
    items: [
      { text: 'Tạo bài thuyết trình', link: '/vi/features/creation' },
      { text: 'Biên tập Dàn ý', link: '/vi/features/outline' },
      { text: 'Viết Mô tả từng trang', link: '/vi/features/descriptions' },
      { text: 'Mẫu thiết kế theo từng trang', link: '/vi/features/templates' },
      { text: 'Sinh & Tinh chỉnh Ảnh Slide', link: '/vi/features/images' },
    ],
  },
  {
    text: 'Tư liệu & Xuất bản',
    items: [
      { text: 'Tư liệu & Tài liệu tham khảo', link: '/vi/features/materials' },
      { text: 'Tùy chọn Xuất bản', link: '/vi/features/export' },
      { text: 'Định dạng Nhập & Xuất Markdown', link: '/vi/features/import-export' },
    ],
  },
  {
    text: 'Nhà phát triển',
    items: [
      { text: 'npm CLI & AI Skills (banana-slides-cli)', link: '/vi/npm-cli' },
      { text: 'Công cụ dòng lệnh Backend (banana-cli)', link: '/vi/cli' },
    ],
  },
  {
    text: 'Khác',
    items: [
      { text: 'Quản lý dự án', link: '/vi/history' },
      { text: 'Tổng quan tính năng', link: '/vi/features/overview' },
      { text: 'Câu hỏi thường gặp (FAQ)', link: '/vi/faq' },
    ],
  },
]

function toCanonicalPath(relativePath: string): string {
  return relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

export default defineConfig({
  title: 'Banana Slides Docs',
  description:
    'Official Banana Slides Documentation — Open-source AI-native presentation maker with two-stage outline control, region inpainting, Standard PPTX, Editable PPTX (Beta), PDF, and self-hosting.',
  outDir: './dist',
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: [/^http:\/\/localhost/],
  markdown: {
    languageAlias: {
      env: 'dotenv',
    },
  },
  sitemap: {
    hostname: HOSTNAME,
  },

  // Keep global head free of AdSense & index directives so 404.html NEVER loads ads or gets indexed
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo/banana.svg' }],
    ['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }],
    ['meta', { name: 'theme-color', content: '#f59e0b' }],
    ['meta', { property: 'og:site_name', content: 'Banana Slides Docs' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:image', content: `${HOSTNAME}/banner.png` }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${HOSTNAME}/banner.png` }],
  ],

  transformHead({ pageData, page }) {
    const relPath = pageData.relativePath || page || ''
    const is404 =
      Boolean(pageData.isNotFound) ||
      relPath === '404.md' ||
      relPath === '404.html' ||
      page === '404.md' ||
      page === '404.html'

    if (is404) {
      return [['meta', { name: 'robots', content: 'noindex, follow' }]]
    }

    const canonicalPath = toCanonicalPath(relPath)
    const canonicalUrl = `${HOSTNAME}/${canonicalPath}`

    const extraHead: HeadConfig[] = [
      ['meta', { name: 'robots', content: 'index, follow, max-image-preview:large' }],
      ['meta', { name: 'google-adsense-account', content: ADSENSE_CLIENT }],
      [
        'script',
        {
          async: '',
          src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`,
          crossorigin: 'anonymous',
        },
      ],
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
    ]

    // Bidirectional hreflang alternates between root (en) and /vi/ pages (skip if already in frontmatter)
    const existingHead = Array.isArray(pageData.frontmatter?.head) ? pageData.frontmatter.head : []
    const existingHreflangs = new Set<string>()
    for (const item of existingHead) {
      if (Array.isArray(item) && item[0] === 'link' && item[1]?.hreflang) {
        existingHreflangs.add(String(item[1].hreflang))
      }
    }

    const isVi = relPath.startsWith('vi/')
    const enRel = isVi ? relPath.slice(3) : relPath
    const viRel = isVi ? relPath : `vi/${relPath}`

    const enExists = fs.existsSync(path.join(DOCS_ROOT, enRel))
    const viExists = fs.existsSync(path.join(DOCS_ROOT, viRel))

    if (enExists) {
      const enUrl = `${HOSTNAME}/${toCanonicalPath(enRel)}`
      if (!existingHreflangs.has('en')) {
        extraHead.push(['link', { rel: 'alternate', hreflang: 'en', href: enUrl }])
      }
      if (!existingHreflangs.has('x-default')) {
        extraHead.push(['link', { rel: 'alternate', hreflang: 'x-default', href: enUrl }])
      }
    }
    if (viExists && !existingHreflangs.has('vi')) {
      const viUrl = `${HOSTNAME}/${toCanonicalPath(viRel)}`
      extraHead.push(['link', { rel: 'alternate', hreflang: 'vi', href: viUrl }])
    }

    return extraHead
  },

  themeConfig: {
    logo: '/logo/banana.svg',
    siteTitle: 'Banana Slides',

    search: {
      provider: 'local',
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/trunganhvu/banana-slides' },
    ],

    footer: {
      message:
        '<a href="https://bananaslides.app/" target="_blank" rel="noopener">Open Web App</a> · <a href="https://bananaslides.app/about" target="_blank" rel="noopener">About</a> · <a href="https://bananaslides.app/contact" target="_blank" rel="noopener">Contact</a> · <a href="https://bananaslides.app/privacy" target="_blank" rel="noopener">Privacy Policy</a> · <a href="https://bananaslides.app/terms" target="_blank" rel="noopener">Terms of Service</a>',
      copyright: '© 2026 Banana Slides — Maintained by Vu Trung Anh.',
    },
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en',
      title: 'Banana Slides Docs',
      themeConfig: {
        nav: [
          { text: 'Quick Start', link: '/quickstart' },
          { text: 'Comparison', link: '/comparison' },
          { text: 'npm CLI & Skills', link: '/npm-cli' },
          { text: 'CLI', link: '/cli' },
          { text: 'Open App ↗', link: 'https://bananaslides.app/' },
        ],
        sidebar: enSidebar,
        outline: { label: 'On this page', level: [2, 3] },
        docFooter: { prev: 'Previous', next: 'Next' },
      },
    },
    vi: {
      label: 'Tiếng Việt',
      lang: 'vi',
      title: 'Tài liệu Banana Slides',
      description:
        'Tài liệu chính thức của Banana Slides — Nền tảng tạo slide PowerPoint 16:9 bằng AI từ ý tưởng, dàn ý hoặc PDF/Word với PPTX chuẩn, Editable PPTX (Beta) và tự triển khai mã nguồn mở.',
      themeConfig: {
        nav: [
          { text: 'Bắt đầu nhanh', link: '/vi/quickstart' },
          { text: 'So sánh', link: '/vi/comparison' },
          { text: 'Triển khai Cloud', link: '/vi/deployment' },
          { text: 'npm CLI & Skills', link: '/vi/npm-cli' },
          { text: 'CLI', link: '/vi/cli' },
          { text: 'Mở Ứng dụng ↗', link: 'https://bananaslides.app/' },
        ],
        sidebar: viSidebar,
        outline: { label: 'Trong trang này', level: [2, 3] },
        docFooter: { prev: 'Trang trước', next: 'Trang tiếp' },
        returnToTopLabel: 'Lên đầu trang',
        sidebarMenuLabel: 'Mục lục',
        darkModeSwitchLabel: 'Giao diện',
      },
    },
  },
})
