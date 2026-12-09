// e2e/camera-permissions.spec.ts
// Row RM13 of ticket 60, added with the Permissions-Policy header (ticket 31, the owner's word of 2026-12-09). The header allows the
// camera for the site itself and switches off the other powerful features. This row uses the browser's own fake camera, not the
// stand-in of e2e/resume-code.spec.ts, so it proves that the served header does not block the real call that Scan a code makes.
import { expect, test } from './accessibility-fixture.ts'
import { press } from './support/typed-dana.ts'
import { openContinue } from './support/typed-continue.ts'

// A launch switch cannot be set inside a describe, so this file holds this one row.
test.use({
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  },
})

test('RM13: the served header allows the camera for the site and for nothing else, and Scan a code opens the browser camera and stops it', async ({
  page,
  browserName,
  a11y,
}) => {
  test.skip(browserName !== 'chromium', 'a fake camera device is a Chromium switch')
  a11y.notApplicable('the scanning view is checked by RM11 of e2e/resume-code.spec.ts')
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await openContinue(page)
  const allowed = await page.evaluate(() => {
    const policy: unknown = Reflect.get(document, 'featurePolicy')
    const allows = (feature: string): boolean =>
      typeof policy === 'object' &&
      policy !== null &&
      Reflect.apply(Reflect.get(policy, 'allowsFeature'), policy, [feature]) === true
    return Object.fromEntries(
      ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'display-capture'].map((feature) => [
        feature,
        allows(feature),
      ]),
    )
  })
  expect(allowed).toEqual({
    camera: true,
    microphone: false,
    geolocation: false,
    payment: false,
    usb: false,
    'display-capture': false,
  })
  await press(page, 'Scan a code')
  const video = page.locator('video[aria-label="Camera view for reading a code"]')
  await expect(video).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stop the camera', exact: true })).toBeFocused()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const stream = document.querySelector('video')?.srcObject
        return stream instanceof MediaStream ? stream.getVideoTracks().map((track) => track.readyState) : []
      }),
    )
    .toEqual(['live'])
  await press(page, 'Stop the camera')
  await expect(video).toHaveCount(0)
})
