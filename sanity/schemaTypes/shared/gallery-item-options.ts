/**
 * The shapes of the gallery's frames. An item's ratio picks both its crop and the frames it fills.
 * `minWidth` is the widest the site shows that ratio (`SIZES` in GalleryInfinite), so the smallest
 * upload that stays sharp. `still` is the size of a website piece's image, browser frame included,
 * and `clip` the size of the screen inside it, so the size a clip must be (`devices` in
 * GalleryInfinite); only a ratio with a `clip` takes a video. `device` names
 * the ratio for website pieces, which only see ratios that have one. `shape` (width over height) and
 * `minHeight` follow from `value` and `minWidth`. Used by galleryItem and OrientationInput.
 */
export const aspectRatios = [
  {
    title: 'Landscape (16:9)',
    value: '16:9',
    minWidth: 1800,
    still: {width: 1920, height: 1080},
    clip: {width: 1920, height: 1008},
    device: 'Desktop',
  },
  {title: 'Portrait (3:4)', value: '3:4', minWidth: 1200},
  {title: 'Square (1:1)', value: '1:1', minWidth: 1200},
].map((frame) => {
  const [across, down] = frame.value.split(':').map(Number)
  const shape = across / down
  return {...frame, shape, minHeight: Math.ceil(frame.minWidth / shape)}
})

/** The frame for an item's ratio, or `undefined` before one is picked. */
export const frameOf = (ratio?: string) => aspectRatios.find(({value}) => value === ratio)

/**
 * The Image Orientation choices website pieces see: the ratios with a `device` name, titled by
 * it.
 */
export const deviceList = aspectRatios
  .filter(({device}) => device)
  .map(({device, value}) => ({title: `${device} (${value})`, value}))

/** Website services by Studio title. Their IDs keep the name each was created with. */
const websiteServices: Record<string, string> = {
  'Website Design': 'service-interactive-design',
  'Website Development': 'service-front-end-development',
}

/** The website services' titles as one phrase, for Studio messages. */
export const websiteServiceNames = Object.keys(websiteServices).join(' and ')

export type ServiceRef = {_ref?: string}

/** Whether an item's services include one of the `websiteServices`. */
export const isWebsite = (services?: ServiceRef[]) =>
  !!services?.some(({_ref}) => _ref && Object.values(websiteServices).includes(_ref))
