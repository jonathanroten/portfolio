import {type StringInputProps, useFormValue} from 'sanity'
import {deviceList, isWebsite} from '../shared/gallery-item-options'

/**
 * The Image Orientation radio, listing only the device sizes for website pieces and every
 * orientation for anything else. Used by galleryItem.
 */
export function OrientationInput(props: StringInputProps) {
  const projectType = useFormValue([...props.path.slice(0, -1), 'projectType']) as
    string | undefined
  if (!isWebsite(projectType)) return props.renderDefault(props)
  const options = {...props.schemaType.options, list: deviceList}
  return props.renderDefault({...props, schemaType: {...props.schemaType, options}})
}
