import { describe, expect, it } from 'vitest'
import { installMode, isIOS } from './install.js'

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  // iPadOS asks for desktop websites, so it says it's a Mac
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
}

describe('isIOS', () => {
  it('spots iPhones, and iPads pretending to be Macs', () => {
    expect(isIOS(UA.iphone)).toBe(true)
    expect(isIOS(UA.ipad, 5)).toBe(true)
  })

  it('leaves real Macs (no touch screen) and Android alone', () => {
    expect(isIOS(UA.ipad, 0)).toBe(false)
    expect(isIOS(UA.android, 5)).toBe(false)
  })
})

describe('installMode', () => {
  it('hides the button once the app is installed', () => {
    expect(installMode({ standalone: true, hasPrompt: true, ios: true })).toBeNull()
  })

  it("uses the browser's own install dialog when it offers one", () => {
    expect(installMode({ standalone: false, hasPrompt: true, ios: false })).toBe('prompt')
  })

  it('shows the Share → Add to Home Screen steps on iPhone and iPad', () => {
    expect(installMode({ standalone: false, hasPrompt: false, ios: true })).toBe('ios')
  })

  it("hides the button in browsers that can't install apps", () => {
    expect(installMode({ standalone: false, hasPrompt: false, ios: false })).toBeNull()
  })
})
