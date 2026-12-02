/* Field metadata for the Website workspace editors. Mirrors the backend's
   src/lib/site.ts — the backend validates; this drives the admin forms. */

export type Field = { key: string; label: string; help?: string; multiline?: boolean; type?: 'text' | 'email' | 'url' };
export type Section = { key: string; label: string; description: string; fields: Field[] };

export const SITE_SECTIONS: Section[] = [
  {
    key: 'settings',
    label: 'Site settings',
    description: 'Name, tagline and contact details shown across the site.',
    fields: [
      { key: 'siteName', label: 'Site name' },
      { key: 'tagline', label: 'Tagline', help: 'One line shown in the hero and share cards.' },
      { key: 'contactEmail', label: 'Contact email', type: 'email' },
      { key: 'contactPhone', label: 'Contact phone', help: 'Optional.' },
    ],
  },
  {
    key: 'social',
    label: 'Social profiles',
    description: 'Full URLs. Empty links are simply hidden on the site.',
    fields: [
      { key: 'instagram', label: 'Instagram', type: 'url' },
      { key: 'linkedin', label: 'LinkedIn', type: 'url' },
      { key: 'x', label: 'X (Twitter)', type: 'url' },
      { key: 'youtube', label: 'YouTube', type: 'url' },
    ],
  },
  {
    key: 'seo',
    label: 'SEO',
    description: 'Search and share-card text for the home page.',
    fields: [
      { key: 'title', label: 'Title tag', help: 'Around 60 characters.' },
      { key: 'description', label: 'Meta description', help: 'Around 155 characters.', multiline: true },
    ],
  },
];

export const sectionByKey = (key: string) => SITE_SECTIONS.find((s) => s.key === key);
