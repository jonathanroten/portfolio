import {type StringInputProps, useFormValue} from 'sanity'
import {deviceList, isWebsite, type ServiceRef} from '../shared/gallery-item-options'

/**
 * The Image Orientation radio, listing only the device sizes for Website Design and Website
 * Development pieces and every orientation for anything else. Used by galleryItem.
 */
export function OrientationInput(props: StringInputProps) {
  const services = useFormValue([...props.path.slice(0, -1), 'services']) as
    ServiceRef[] | undefined
  if (!isWebsite(services)) return props.renderDefault(props)
  const options = {...props.schemaType.options, list: deviceList}
  return props.renderDefault({...props, schemaType: {...props.schemaType, options}})
}
