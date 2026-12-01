// Unit rows for printSheet: the order of the lock and the print call.
import { describe, expect, test } from 'vite-plus/test'
import type { Command } from '../../../packages/domain'
import { printSheet } from './print-sheet'

describe('printSheet', () => {
  test('L1 a filled sheet sends lockDayOne before the print call', () => {
    const order: string[] = []
    printSheet({
      filled: true,
      dispatch: (command: Command) => order.push(command.type),
      print: () => order.push('print'),
    })
    expect(order).toEqual(['lockDayOne', 'print'])
  })

  test('L2 a blank sheet only prints', () => {
    const order: string[] = []
    printSheet({
      filled: false,
      dispatch: (command: Command) => order.push(command.type),
      print: () => order.push('print'),
    })
    expect(order).toEqual(['print'])
  })

  test('L3 a refused print call still leaves the lock sent and throws nothing', () => {
    const order: string[] = []
    printSheet({
      filled: true,
      dispatch: (command: Command) => order.push(command.type),
      print: () => {
        order.push('print')
        throw new Error('no printer')
      },
    })
    expect(order).toEqual(['lockDayOne', 'print'])
  })
})
