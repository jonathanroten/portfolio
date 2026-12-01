import type {ObjectInputProps} from 'sanity'

const isField = (name: string) => (member: ObjectInputProps['members'][number]) =>
  member.kind === 'field' && member.name === name

/**
 * The gallery item form with the image upload moved below Image Orientation, so the piece's type
 * and shape come before the file. Falls back to the upload on top if either field is missing. Used
 * by galleryItem.
 */
export function GalleryItemInput(props: ObjectInputProps) {
  const upload = props.members.find(isField('asset'))
  const rest = props.members.filter((member) => member !== upload)
  const after = rest.findIndex(isField('aspectRatio'))
  if (!upload || after < 0) return props.renderDefault(props)
  const members = [...rest.slice(0, after + 1), upload, ...rest.slice(after + 1)]
  return props.renderDefault({...props, members})
}
