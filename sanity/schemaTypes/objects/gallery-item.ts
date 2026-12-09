import {
  defineArrayMember,
  defineField,
  defineType,
  type FileValue,
  type ImageValue,
  type ValidationContext,
} from 'sanity'
import {getImageDimensions} from '@sanity/asset-utils'
import {GalleryItemPreview} from '../components/GalleryItemPreview'
import {altField} from '../shared/alt-field'
import {OrientationInput} from '../components/OrientationInput'
import {
  aspectRatios,
  brandTitle,
  deviceList,
  frameOf,
  isWebsite,
  projectTypes,
  websiteTitle,
} from '../shared/gallery-item-options'

/** Whether an item is a website piece with a ratio that has a website size, so can have a video. */
const takesVideo = (item?: {aspectRatio?: string; projectType?: string}) =>
  !!frameOf(item?.aspectRatio)?.website && isWebsite(item?.projectType)

const deviceTitles = deviceList.map(({title}) => title).join(' or ')

type GalleryItemValue = ImageValue & {
  projectType?: string
  aspectRatio?: string
  video?: FileValue
}

/** Cloudflare's largest static file. A bigger clip fails the site's deploy. */
const clipLimit = 25 * 1024 * 1024

/** The clip size the Video field asks for, so clips start quickly. */
const clipTarget = 3 * 1000 * 1000

/** `clipLimit` as the Studio writes it. */
const clipLimitText = `${clipLimit / 1024 / 1024} MiB`

/** `clipTarget` as the Studio writes it. */
const clipTargetText = `${clipTarget / 1000 / 1000} MB`

type ClipAsset = {size: number; url: string}

type ClipFrame = {width: number; height: number}

const clipAssets = new Map<string, Promise<ClipAsset | null>>()

const clipFrames = new Map<string, Promise<ClipFrame | null>>()

/**
 * Size in bytes and URL of an uploaded clip, or `null` when they can't be read. Fetched once per
 * file, since a file never changes; a failed read is tried again next time.
 */
const clipAsset = (ref: string, {getClient}: ValidationContext) => {
  const cached = clipAssets.get(ref)
  if (cached) return cached
  const asset = getClient({apiVersion: '2026-11-27'})
    .fetch<Partial<ClipAsset> | null>('*[_id == $ref][0]{size, url}', {ref})
    .then(
      (found) => (found?.size && found.url ? {size: found.size, url: found.url} : null),
      () => null,
    )
    .then((found) => {
      if (!found) clipAssets.delete(ref)
      return found
    })
  clipAssets.set(ref, asset)
  return asset
}

/**
 * Width and height of a clip, read by opening it in the browser, or `null` when it won't open
 * (often a codec other than H.264). Read once per file, like `clipAsset`.
 */
const clipFrame = (url: string) => {
  const cached = clipFrames.get(url)
  if (cached) return cached
  const frame = new Promise<ClipFrame | null>((resolve) => {
    const video = document.createElement('video')
    const timer = setTimeout(() => done(null), 10_000)
    const done = (found: ClipFrame | null) => {
      clearTimeout(timer)
      video.removeAttribute('src')
      video.load()
      resolve(found)
    }
    video.preload = 'metadata'
    video.muted = true
    video.onloadedmetadata = () => done({width: video.videoWidth, height: video.videoHeight})
    video.onerror = () => done(null)
    video.src = url
  }).then((found) => {
    if (!found) clipFrames.delete(url)
    return found
  })
  clipFrames.set(url, frame)
  return frame
}

/** The item's frame, still size and crop insets, or `null` before an image and ratio are set. */
const measure = (item?: GalleryItemValue) => {
  const frame = frameOf(item?.aspectRatio)
  if (!item?.asset?._ref || !frame) return null
  const {width, height} = getImageDimensions(item.asset._ref)
  const {top = 0, bottom = 0, left = 0, right = 0} = item.crop ?? {}
  return {frame, width, height, top, bottom, left, right}
}

const minSizes = aspectRatios
  .map(({value, minWidth, minHeight}) => `${value} (${minWidth} × ${minHeight})`)
  .join(', ')

const websiteSizes = aspectRatios
  .flatMap(({value, website}) =>
    website ? [`${value} (${website.width} × ${website.height})`] : [],
  )
  .join(', ')

const clipRequirements = aspectRatios
  .flatMap(({website}) =>
    website
      ? [
          `${website.width} × ${website.height} MP4 (H.264), browser bar included, no sound, under ${clipTargetText}.`,
        ]
      : [],
  )
  .join(' ')

export const galleryItem = defineType({
  name: 'galleryItem',
  title: 'Gallery Item',
  type: 'image',
  options: {hotspot: true},
  components: {preview: GalleryItemPreview},
  fields: [
    altField,
    defineField({
      name: 'services',
      type: 'array',
      description: 'Shown as a caption under image.',
      of: [defineArrayMember({type: 'reference', to: [{type: 'service'}]})],
      validation: (rule) => rule.required().unique(),
    }),
    defineField({
      name: 'projectType',
      type: 'string',
      description: 'The options below change based on the selected type.',
      options: {list: projectTypes, layout: 'radio', direction: 'horizontal'},
      initialValue: projectTypes[0].value,
    }),
    defineField({
      name: 'aspectRatio',
      title: 'Image Orientation',
      type: 'string',
      description: `${brandTitle} minimum sizes: ${minSizes}. ${websiteTitle} size: ${websiteSizes} PNG.`,
      options: {
        list: aspectRatios.map(({title, value}) => ({title, value})),
        layout: 'radio',
        direction: 'horizontal',
      },
      components: {input: OrientationInput},
      initialValue: '16:9',
      validation: (rule) => [
        rule.required(),
        rule.custom<string>((ratio, context) =>
          isWebsite((context.parent as GalleryItemValue | undefined)?.projectType) &&
          !deviceList.some(({value}) => value === ratio)
            ? `Pick ${deviceTitles}. ${websiteTitle} pieces use device sizes.`
            : true,
        ),
      ],
    }),
    defineField({
      name: 'video',
      title: 'Optional Video',
      type: 'file',
      description: `Plays when the item is selected. Without one, the image shows instead. Requirements: ${clipRequirements}`,
      options: {accept: 'video/mp4'},
      hidden: ({parent, value}) => !value && !takesVideo(parent),
      validation: (rule) => [
        rule.custom<FileValue>(async (clip, context) => {
          const ref = clip?.asset?._ref
          const asset = ref ? await clipAsset(ref, context) : null
          return asset && asset.size > clipLimit
            ? `Over Cloudflare's ${clipLimitText} file limit, so the site can't deploy. Export a smaller clip.`
            : true
        }),
        rule
          .custom<FileValue>(async (clip, context) => {
            const ref = clip?.asset?._ref
            if (!ref) return true
            const asset = await clipAsset(ref, context)
            if (!asset) {
              return `Couldn't check this clip's size. Make sure it's under ${clipLimitText}, or the site can't deploy.`
            }
            return asset.size > clipTarget
              ? `Over ${clipTargetText}. Aim for under ${clipTargetText} so the clip starts quickly.`
              : true
          })
          .warning(),
      ],
    }),
  ],
  validation: (rule) => [
    rule.custom<GalleryItemValue>((item) => {
      if (!item?.video?.asset) return true
      const orientation = frameOf(item.aspectRatio)
      if (orientation && !orientation.website) {
        return {
          message: `${orientation.title} can't have a video, so it never plays. Remove it.`,
          path: ['video'],
        }
      }
      if (orientation && !takesVideo(item)) {
        return {
          message: `Only ${websiteTitle} pieces have a video. Pick ${websiteTitle} under Project Type, or remove the video.`,
          path: ['video'],
        }
      }
      const still = measure(item)
      if (!still) return true
      const {frame, width, height, top, bottom, left, right} = still
      return top || bottom || left || right || Math.abs(width / height - frame.shape) > 0.001
        ? `The video covers the uncropped still, so the image must be exactly ${frame.value} with no crop.`
        : true
    }),
    rule
      .custom<GalleryItemValue>(async (item, context) => {
        const ref = item?.video?.asset?._ref
        const size = frameOf(item?.aspectRatio)?.website
        if (!ref || !size || context.environment !== 'studio') return true
        const asset = await clipAsset(ref, context)
        if (!asset) return true
        const frame = await clipFrame(asset.url)
        if (!frame) {
          return {
            message: "Couldn't open this clip to check its size. Make sure it's an H.264 MP4.",
            path: ['video'],
          }
        }
        return frame.width === size.width && frame.height === size.height
          ? true
          : {
              message: `This clip is ${frame.width} × ${frame.height}. ${item?.aspectRatio} needs ${size.width} × ${size.height}, browser bar included.`,
              path: ['video'],
            }
      })
      .warning(),
    rule
      .custom<GalleryItemValue>((item) => {
        const still = measure(item)
        if (!still) return true
        const {frame, width, height, top, bottom, left, right} = still
        const croppedWidth = Math.round(
          Math.min(width * (1 - left - right), height * (1 - top - bottom) * frame.shape),
        )
        return croppedWidth < frame.minWidth
          ? `Too small for ${frame.value}: ${croppedWidth} px wide after cropping. Needs a minimum size of ${frame.minWidth} × ${frame.minHeight} px.`
          : true
      })
      .warning(),
  ],
  preview: {
    select: {title: 'alt', aspectRatio: 'aspectRatio', media: 'asset'},
  },
})
