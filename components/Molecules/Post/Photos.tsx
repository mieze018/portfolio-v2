import { Photo } from 'components/Molecules/Post/Photo'

import type { workPhotoType } from 'libs/works'

export const Photos = ({ photos, isColumn }: { photos: workPhotoType[]; isColumn: boolean }) => (
  <>
    {photos.map((photo) => (
      <Photo key={photo.original_size.url} photo={photo} isColumn={isColumn} />
    ))}
  </>
)
