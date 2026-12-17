// e2e/support/ports.ts
// Non-colliding default ports for Playwright's static-export test servers (4183 / 4185),
// configurable via E2E_PORT / E2E_WITHDRAWN_PORT so local preview servers on 4173 never collide.
export const E2E_PORT = process.env['E2E_PORT'] ?? '4183'
export const E2E_WITHDRAWN_PORT = process.env['E2E_WITHDRAWN_PORT'] ?? '4185'
export const E2E_BASE_URL = `http://127.0.0.1:${E2E_PORT}`
export const E2E_ORIGIN = `${E2E_BASE_URL}/`
export const E2E_WITHDRAWN_URL = `http://127.0.0.1:${E2E_WITHDRAWN_PORT}`
export const E2E_WITHDRAWN_ORIGIN = `${E2E_WITHDRAWN_URL}/`
