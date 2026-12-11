// e2e/support/register-addresses.ts
// Every official link address held in the shipped content register.
import { register } from '../../src/packages/content/register.ts'

export function registerAddresses(): string[] {
  const urls: string[] = []
  for (const record of register) {
    if ('links' in record) {
      for (const link of record.links) urls.push(link.url)
    }
  }
  return urls
}
