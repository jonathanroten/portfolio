import {defineField} from 'sanity'

/**
 * The required alt text on every image the site shows. Used by caseStudyImage, caseStudy's Hero
 * Image and galleryItem.
 */
export const altField = defineField({
  name: 'alt',
  title: 'Alternative Text',
  type: 'string',
  description:
    'Describe the image for people who cannot see it. The site uses this, not the Alt Text in Media.',
  validation: (rule) => rule.required(),
})
