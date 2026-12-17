// e2e/support/register-addresses.ts
// Every official link address held in the shipped content register, plus the California ZIP table Census link once (ticket 29, row L1b).
import { zipTableSource } from '../../src/content/california.ts'
import { register } from '../../src/content/register.ts'

export function registerAddresses(): string[] {
  const urls: string[] = []
  for (const record of register) {
    if ('links' in record) {
      for (const link of record.links) urls.push(link.url)
    }
  }
  urls.push(zipTableSource.link.url)
  return urls
}
