import type { LocalApi } from 'libs/@type/api/local'
import type { PageObject } from 'libs/@type/api/notion'
import type { workType } from 'libs/works'

export type aboutDataType = {
  socialLinks: LocalApi.SnsLink[]
  fallbackData: {
    prizes: PageObject[]
    workExperience: PageObject[]
    workExperienceGenre: PageObject[]
    events: PageObject[]
  }
}

export type contactDataType = {
  fallbackData: { workAcceptanceStatus: PageObject }
}

export type portfolioContentType = {
  posts: workType[]
  socialLinks: LocalApi.SnsLink[]
  about: aboutDataType['fallbackData']
  contact: contactDataType['fallbackData']
}
