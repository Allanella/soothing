export type SiteContent = {
  heroEyebrow: string
  heroTitle: string
  heroTitleEm: string
  heroLede: string
  heroLocation: string
  aboutEyebrow: string
  aboutTitle: string
  aboutTitleEm: string
  aboutCopy: string
  motto1Title: string
  motto1Body: string
  motto2Title: string
  motto2Body: string
  teamEyebrow: string
  teamTitle: string
  teamTitleEm: string
  teamIntro: string
  founderRole: string
  founderName: string
  founderBio: string
  founderQuote: string
  visionTitle: string
  visionBody: string
  missionTitle: string
  missionBody: string
  servicesEyebrow: string
  servicesTitle: string
  servicesTitleEm: string
  servicesIntro: string
  galleryEyebrow: string
  galleryTitle: string
  galleryTitleEm: string
  galleryIntro: string
  processEyebrow: string
  processTitle: string
  processTitleEm: string
  processIntro: string
  promiseEyebrow: string
  promiseText: string
  footerNote: string
  contactAddress: string
  contactEmail: string
  contactPhone: string
  contactSocials: string
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroEyebrow: 'EXCEPTIONAL INTERIORS',
  heroTitle: 'Curated for Life.',
  heroTitleEm: 'Crafted for Legacy.',
  heroLede:
    'Bespoke interior design and complete spatial experiences for distinguished residential, commercial, hospitality, healthcare, retail, and corporate environments across Africa and beyond.',
  heroLocation: 'SOOTHING INTERIORS STUDIO | KAMPALA, UGANDA',
  aboutEyebrow: 'OUR STORY & APPROACH',
  aboutTitle: 'Design that begins with',
  aboutTitleEm: 'people, not spaces.',
  aboutCopy:
    'Soothing Interiors was established on the conviction that thoughtfully designed spaces have the power to shape how people live, work, think, connect, and flourish. We reject short-lived trends in favor of timeless principles, believing that true luxury is defined by purpose, intention, comfort, and extraordinary craftsmanship rather than excess.',
  motto1Title: 'Curated for Life',
  motto1Body:
    'Every environment is designed around the people who live, work, gather, heal, learn, create, and celebrate within it. Every material selection, proportion, and finish is carefully considered to enrich everyday life.',
  motto2Title: 'Crafted for Legacy',
  motto2Body:
    'Our responsibility extends far beyond project completion. We create spaces that remain relevant, valuable, and inspiring for generations—spaces families inherit and businesses grow within.',
  teamEyebrow: 'LEADERSHIP & STUDIO TEAM',
  teamTitle: 'The Minds Behind',
  teamTitleEm: 'The Legacy.',
  teamIntro: 'Our studio brings together creative vision, technical discipline, and precise execution.',
  founderRole: 'FOUNDER & PRINCIPAL DESIGNER',
  founderName: 'Founder Name',
  founderBio:
    'Driven by a profound belief in spatial transformation, the Founder established Soothing Interiors to redefine luxury across East Africa. With a background spanning spatial architecture, procurement, and art direction, they guide every project through careful listening, disciplined planning, and an unwavering commitment to craftsmanship.',
  founderQuote: 'Luxury is defined by purpose, comfort, and timeless beauty—not excess.',
  visionTitle: "To become Africa's most respected luxury interior design studio.",
  visionBody:
    'Recognised globally for creating timeless spaces through exceptional design, innovative thinking, meticulous craftsmanship, and an uncompromising commitment to excellence.',
  missionTitle: 'Delivering complete spatial experiences with precision.',
  missionBody:
    'To design, curate, and deliver extraordinary environments through technical precision, disciplined project management, and seamless execution—providing an experience defined by trust, transparency, and lasting value.',
  servicesEyebrow: 'OUR SPECIALISATIONS',
  servicesTitle: 'Spaces',
  servicesTitleEm: 'with purpose.',
  servicesIntro:
    'We serve residential, commercial, hospitality, healthcare, retail, institutional, and corporate clients through an integrated design approach.',
  galleryEyebrow: 'STUDIO ARCHIVE',
  galleryTitle: 'Visuals of',
  galleryTitleEm: 'Excellence.',
  galleryIntro: 'A complete look into our executed spaces, architectural details, and material finishes.',
  processEyebrow: 'HOW WE WORK',
  processTitle: 'Our Studio',
  processTitleEm: 'Process.',
  processIntro:
    'A clear, considered process designed to protect the quality of the outcome and make the experience feel composed from beginning to end.',
  promiseEyebrow: 'OUR BRAND PROMISE',
  promiseText:
    'We listen before we design. We understand before we create. We plan before we build. We refine before we deliver.',
  footerNote: 'Curated for life.\nCrafted for legacy.',
  contactAddress: 'L2 04, Aston Mall\nNtinda-Kiwatule Rd, Kampala\nUganda',
  contactEmail: 'info@soothinginteriorsltd.com',
  contactPhone: '+256 775 818 496',
  contactSocials: 'INSTAGRAM  /  PINTEREST  /  LINKEDIN',
}

export function mergeSiteContent(partial?: Partial<SiteContent> | null): SiteContent {
  return { ...DEFAULT_SITE_CONTENT, ...(partial || {}) }
}

export const SITE_CONTENT_FIELDS: Array<{
  key: keyof SiteContent
  label: string
  section: string
  multiline?: boolean
}> = [
  { key: 'heroEyebrow', label: 'Hero eyebrow', section: 'Home hero' },
  { key: 'heroTitle', label: 'Hero title', section: 'Home hero' },
  { key: 'heroTitleEm', label: 'Hero title (italic line)', section: 'Home hero' },
  { key: 'heroLede', label: 'Hero description', section: 'Home hero', multiline: true },
  { key: 'heroLocation', label: 'Hero location line', section: 'Home hero' },
  { key: 'aboutEyebrow', label: 'About eyebrow', section: 'About' },
  { key: 'aboutTitle', label: 'About title', section: 'About' },
  { key: 'aboutTitleEm', label: 'About title (italic)', section: 'About' },
  { key: 'aboutCopy', label: 'About story', section: 'About', multiline: true },
  { key: 'motto1Title', label: 'Motto 1 title', section: 'About' },
  { key: 'motto1Body', label: 'Motto 1 text', section: 'About', multiline: true },
  { key: 'motto2Title', label: 'Motto 2 title', section: 'About' },
  { key: 'motto2Body', label: 'Motto 2 text', section: 'About', multiline: true },
  { key: 'teamEyebrow', label: 'Team eyebrow', section: 'Team' },
  { key: 'teamTitle', label: 'Team title', section: 'Team' },
  { key: 'teamTitleEm', label: 'Team title (italic)', section: 'Team' },
  { key: 'teamIntro', label: 'Team intro', section: 'Team', multiline: true },
  { key: 'founderRole', label: 'Founder role', section: 'Team' },
  { key: 'founderName', label: 'Founder name', section: 'Team' },
  { key: 'founderBio', label: 'Founder bio', section: 'Team', multiline: true },
  { key: 'founderQuote', label: 'Founder quote', section: 'Team', multiline: true },
  { key: 'visionTitle', label: 'Vision headline', section: 'Philosophy' },
  { key: 'visionBody', label: 'Vision text', section: 'Philosophy', multiline: true },
  { key: 'missionTitle', label: 'Mission headline', section: 'Philosophy' },
  { key: 'missionBody', label: 'Mission text', section: 'Philosophy', multiline: true },
  { key: 'servicesEyebrow', label: 'Services eyebrow', section: 'Services intro' },
  { key: 'servicesTitle', label: 'Services title', section: 'Services intro' },
  { key: 'servicesTitleEm', label: 'Services title (italic)', section: 'Services intro' },
  { key: 'servicesIntro', label: 'Services intro', section: 'Services intro', multiline: true },
  { key: 'galleryEyebrow', label: 'Gallery eyebrow', section: 'Gallery' },
  { key: 'galleryTitle', label: 'Gallery title', section: 'Gallery' },
  { key: 'galleryTitleEm', label: 'Gallery title (italic)', section: 'Gallery' },
  { key: 'galleryIntro', label: 'Gallery intro', section: 'Gallery', multiline: true },
  { key: 'processEyebrow', label: 'Process eyebrow', section: 'Process' },
  { key: 'processTitle', label: 'Process title', section: 'Process' },
  { key: 'processTitleEm', label: 'Process title (italic)', section: 'Process' },
  { key: 'processIntro', label: 'Process intro', section: 'Process', multiline: true },
  { key: 'promiseEyebrow', label: 'Promise eyebrow', section: 'Brand promise' },
  { key: 'promiseText', label: 'Brand promise', section: 'Brand promise', multiline: true },
  { key: 'footerNote', label: 'Footer note', section: 'Contact & footer', multiline: true },
  { key: 'contactAddress', label: 'Studio address', section: 'Contact & footer', multiline: true },
  { key: 'contactEmail', label: 'Email', section: 'Contact & footer' },
  { key: 'contactPhone', label: 'Phone', section: 'Contact & footer' },
  { key: 'contactSocials', label: 'Social line', section: 'Contact & footer' },
]
