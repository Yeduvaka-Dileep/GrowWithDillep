import { describe, expect, it } from 'vitest'

import { buildXlsx, columnName } from './xlsx'

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

describe('xlsx writer', () => {
  it('names columns like Excel', () => {
    expect(columnName(0)).toBe('A')
    expect(columnName(25)).toBe('Z')
    expect(columnName(26)).toBe('AA')
    expect(columnName(701)).toBe('ZZ')
  })

  it('writes a ZIP with the workbook parts, escaped text and numbers', () => {
    const bytes = buildXlsx([
      {
        name: 'Orders/Dec',
        rows: [
          ['Name', 'Amount'],
          ['Priya & <Co>', 1299.5],
        ],
      },
    ])
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    const content = text(bytes)
    expect(content).toContain('xl/worksheets/sheet1.xml')
    expect(content).toContain('Priya &amp; &lt;Co&gt;')
    expect(content).toContain('<v>1299.5</v>')
    expect(content).toContain('name="Orders Dec"')
  })
})
