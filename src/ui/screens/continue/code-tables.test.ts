// The resume code keeps its own copies of the screens' cost names, route ids and channel ids (ticket 60, decision 4), so a
// later change of wording on a screen never changes what an old code means. This test fails when a screen and a table differ,
// so a changed option is noticed and chosen about.
import { describe, expect, test } from 'vite-plus/test'
import { RESUME_CHANNEL_IDS, RESUME_NAMES, RESUME_ROUTE_IDS } from '../../../packages/domain'
import { EVERYDAY_OPTIONS, FEE_GROUP, OWED_OPTIONS } from '../guided/guided-words'
import { channelOptions, NOT_SURE, routeOptions } from '../record/record-form'

const GUIDED_NAMES = [
  EVERYDAY_OPTIONS.food,
  EVERYDAY_OPTIONS.transport,
  OWED_OPTIONS.housing,
  OWED_OPTIONS.phone,
  OWED_OPTIONS.childSupport,
  OWED_OPTIONS.collection,
  OWED_OPTIONS.creditCard,
  FEE_GROUP,
]
/** The names the example sessions and the word tables carry that the guided start does not offer. */
const EXAMPLE_NAMES = ['Bus', 'Contact', 'Family contribution', 'Essentials', 'Credit card minimum']

describe('the resume code tables against the screens', () => {
  test('the preset names are the guided start options and the example names, each once', () => {
    expect(new Set(RESUME_NAMES).size).toBe(RESUME_NAMES.length)
    expect(new Set(RESUME_NAMES)).toEqual(new Set([...GUIDED_NAMES, ...EXAMPLE_NAMES]))
    expect(RESUME_NAMES).toHaveLength(13)
  })

  test('the route ids are the places the Record screen offers, in order', () => {
    const offered = routeOptions('2026-12-01', null).map((option) => option.value)
    expect(RESUME_ROUTE_IDS.filter((id) => id !== null)).toEqual(offered)
  })

  test('the channel ids are the channels of those places, in order', () => {
    const channels = routeOptions('2026-12-01', null).flatMap((place) =>
      channelOptions(place.value)
        .filter((option) => option.value !== NOT_SURE)
        .map((option) => option.value),
    )
    expect(RESUME_CHANNEL_IDS.filter((id) => id !== null)).toEqual(channels)
  })
})
