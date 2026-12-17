// The resume code keeps its own copies of the screens' cost names, route ids and channel ids (ticket 60, decision 4), so a
// later change of wording on a screen never changes what an old code means. This test fails when a screen and a table differ,
// so a changed option is noticed and chosen about.
import { describe, expect, test } from 'vite-plus/test'
import { RESUME_CHANNEL_IDS, RESUME_NAMES, RESUME_ROUTE_IDS } from '../../domain'
import { channelOptions, NOT_SURE, routeOptions } from '../../design/primitives/forms/record-form'

const PRESET_NAMES = [
  'Food',
  'Bus or transport',
  'Rent or housing',
  'Phone',
  'Child support',
  'Collection payment',
  'Credit card bill',
  'Release card fee',
]
/** The names the example sessions and the word tables carry in addition to the preset names. */
const EXAMPLE_NAMES = ['Bus', 'Contact', 'Family contribution', 'Essentials', 'Credit card minimum']

describe('the resume code tables against the screens', () => {
  test('the preset names are the standard options and the example names, each once', () => {
    expect(new Set(RESUME_NAMES).size).toBe(RESUME_NAMES.length)
    expect(new Set(RESUME_NAMES)).toEqual(new Set([...PRESET_NAMES, ...EXAMPLE_NAMES]))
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
