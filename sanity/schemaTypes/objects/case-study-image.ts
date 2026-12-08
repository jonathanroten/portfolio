import {defineField, defineType} from 'sanity'
import {altField} from '../shared/alt-field'

export const caseStudyImage = defineType({
  name: 'caseStudyImage',
  title: 'Case Study Image',
  type: 'image',
  options: {hotspot: true},
  fields: [
    altField,
    defineField({
      name: 'layout',
      type: 'string',
      description: 'Default sits in the two-column grid; full width spans both columns.',
      options: {
        list: [
          {title: 'Default', value: 'default'},
          {title: 'Full Width', value: 'fullWidth'},
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'default',
      validation: (rule) => rule.required(),
    }),
  ],
})
