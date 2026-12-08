import type { GridDimensions, LayoutTemplate } from '@/types/editor'

type Preset = readonly [id: string, rows: string, name?: string]

export interface PresetTemplate extends LayoutTemplate {
  grid: GridDimensions
}

// Each line describes one thumbnail in display order. A repeated letter spans
// multiple tracks, and letters follow the order in which photos fill the slots.
const PRESETS_BY_IMAGE_COUNT: readonly (readonly Preset[])[] = [
  [
    ['single', 'a', '单图'],
  ],
  [
    ['two-rows', 'a/b', '上下双图'],
    ['two-columns', 'ab', '左右双图'],
  ],
  [
    ['three-columns', 'abc/abc/abc', '三列'],
    ['three-rows', 'aaa/bbb/ccc', '三行'],
    ['three-feature-top', 'aa/bc', '上一下二'],
    ['three-feature-bottom', 'ab/cc', '上二下一'],
    ['three-feature-left', 'ab/ac', '左一右二'],
    ['three-feature-right', 'ab/cb', '左二右一'],
    ['three-feature-wide-left', 'aab/aac/aac', '左侧主图'],
    ['three-feature-wide-top', 'aaa/aaa/bcc', '顶部主图'],
  ],
  [
    ['four-grid', 'ab/cd', '四宫格'],
    ['four-columns', 'abcd/abcd/abcd/abcd', '四列'],
    ['four-rows', 'aaaa/bbbb/cccc/dddd', '四行'],
    ['four-feature-top', 'aaa/bcd', '上一下三'],
    ['four-feature-bottom', 'abc/ddd', '上三下一'],
    ['four-feature-left', 'ab/ac/ad', '左一右三'],
    ['4-l-feat', 'abb/acd', '左侧主图'],
    ['4-r-feat', 'aab/dcb', '右侧主图'],
    ['4-121', 'aa/bc/dd'],
    ['4-212', 'abc/adc'],
    ['4-g3x2-alt', 'ac/ad/bd'],
  ],
  [
    ['5-center', 'aab/cdb/cee'],
    ['5-l3r2', 'abb/cdd/edd'],
    ['5-131', 'abc/adc/aec'],
    ['5-l2r3', 'ab/ac/de'],
    ['5-t2b3', 'aab/cde'],
    ['5-center-h-bar', 'ab/cc/de'],
    ['5-t2b3-split', 'aaabbb/ccddee'],
    ['5-l1r4-col', 'ab/ac/ad/ae'],
    ['5-t-feat-r', 'abb/cde'],
    ['5-t1b4-grid', 'aa/bc/de'],
    ['5-r1l4-col', 'ae/be/ce/de'],
    ['5-cross-center', 'aaa/bcd/eee'],
    ['5-l-tall-r-split', 'abb/acd/aee'],
  ],
  [
    ['6-g3x2', 'ab/cd/ef'],
    ['6-g2x3', 'abc/def'],
    ['6-center', 'aaab/cddb/cdde/cffe'],
    ['6-123', 'aaaaaa/bbbccc/ddeeff'],
    ['6-321', 'aabbcc/dddeee/ffffff'],
    ['6-231', 'aaabbb/ccddee/ffffff'],
    ['6-222', 'aab/cdd/eef'],
    ['6-1133', 'aaa/aaa/bcd/efd'],
    ['6-223r', 'aab/aac/def'],
    ['6-223l', 'abb/cbb/def'],
    ['6-114', 'aaaaa/aaaaa/bcdef'],
    ['6-3333', 'aabc/aabc/deff/deff'],
  ],
  [
    ['7-main', 'aabb/aabb/ccde/ccfg'],
    ['7-h-center-band', 'abc/ddd/efg'],
    ['7-w-center-band', 'abc/dbe/fbg'],
    ['7-feat-l', 'ab/ac/de/fg'],
    ['7-feat-t', 'ab/cd/ef/gf'],
    ['7-311', 'aaa/bcd/efg'],
    ['7-113', 'abc/def/ggg'],
    ['7-232', 'aaabbb/ccddee/fffggg'],
    ['7-124', 'aaab/aaac/defg'],
    ['7-323', 'abbb/cbbb/defg'],
    ['7-313', 'abc/dde/ddf/ddg'],
    ['7-331', 'abcd/eeef/eeeg'],
    ['7-233', 'aaabbb/aaabbb/ccddee/ffddgg'],
    ['7-333', 'abb/cde/fgg'],
    ['7-346', 'aabbcc/ddbbcc/eeefff/eeeggg'],
    ['7-121', 'aaaaabbbbbbb/aaaaabbbbbbb/aaaaabbbbbbb/cccccbbbbbbb/cccccddddddd/cccccddddddd/' +
      'eeeeeddddddd/eeeeeddddddd/eeeeefffffff/gggggfffffff/gggggfffffff/gggggfffffff'],
  ],
  [
    ['8-g4x2', 'ab/cd/ef/gh'],
    ['8-g2x4', 'abcd/efgh'],
    ['8-222', 'aabc/ddbc/efgg/efhh'],
    ['8-l2-tall-r6-grid', 'abcd/aefd/aghd'],
    ['8-sandwich-6', 'aaa/bcd/efg/hhh'],
    ['8-313', 'aabb/aabb/cdef/gghh/gghh'],
    ['8-131', 'aabcc/aadcc/eefgg/eehgg'],
    ['8-134', 'aaab/aaac/aaad/efgh'],
    ['8-431', 'abcd/efff/gfff/hfff'],
    ['8-323', 'aabbcc/dddeee/ffgghh'],
    ['8-363', 'abc/abc/dbe/dfe/gfh/gfh'],
    ['8-344', 'abcc/dbcc/eefg/eefh'],
  ],
  [
    ['9-grid', 'abc/def/ghi'],
    ['9-144-grid', 'aaaa/bcde/fghi'],
    ['9-414-grid', 'abcd/eeee/fghi'],
    ['9-441-grid', 'abcd/efgh/iiii'],
    ['9-211-grid', 'aabc/aade/fghi'],
    ['9-112-grid', 'abcd/efgg/higg'],
    ['9-334-grid', 'abbc/dbbe/fghi'],
    ['9-434-grid', 'abbc/dbbe/fbbg/hbbi'],
    ['9-344-grid', 'abcd/eeee/eeee/fghi'],
    ['9-424-grid', 'aabc/aabc/ddef/gghi'],
    ['9-116-grid', 'aaabbb/aaabbb/aaabbb/cccdde/cccddf/cccghi'],
    ['9-611-grid', 'aabccc/aadccc/efgccc/hhhiii/hhhiii/hhhiii'],
    ['9-cen-grid', 'aabb/cdde/cdde/fghi'],
    ['9-quad-fill-grid', 'aabc/aabc/ddee/fghi'],
    ['9-mid-strip-grid', 'aabb/aacc/defg/dehi'],
  ],
  [
    ['10-g5x2', 'ab/cd/ef/gh/ij'],
    ['10-t2b8-grid', 'aabb/cdef/ghij'],
    ['10-424-grid', 'abcd/eeff/ghij'],
    ['10-4x3-grid', 'aaa/bcd/efg/hij'],
    ['10-5x5-grid', 'aaaab/aaaac/aaaad/aaaae/fghij'],
    ['10-4x4-grid', 'aabc/aade/fghh/ijhh'],
    ['10-8x8-grid', 'aaaabbbb/aaaabbbb/aaaabbbb/aaaabbbb/ccccddee/ccccddee/ccccffgh/ccccffij'],
    ['10-442-grid', 'abcd/eeff/eeff/ghij'],
    ['10-6x6-grid', 'aabbcc/aabbcc/ddeeff/ddggff/hhiijj/hhiijj'],
  ],
  [
    ['11-4c4-t', 'abcd/effg/effg/hijk'],
    ['11-4x4-t', 'abbc/deef/geeh/ijjk'],
    ['11-4x6-t', 'aaabbb/ccddee/ffgghh/iijjkk'],
    ['11-feat-t', 'aaaaa/bcdef/ghijk'],
    ['11-feat-c', 'abcde/fffff/ghijk'],
    ['11-feat-f', 'abcde/fghij/kkkkk'],
  ],
  [
    ['12-g4x3', 'abc/def/ghi/jkl'],
    ['12-g3x4', 'abcd/efgh/ijkl'],
    ['12-top-bottom', 'aaaa/bbbb/ccdd/eeff/ghij/kkll'],
    ['12-center-focus', 'abbc/dbbe/fghi/jkll'],
    ['12-quad-emphasis', 'aabb/cdee/ffgh/ijkl'],
    ['12-trio-emphasis', 'aabc/aade/fghi/jkll'],
  ],
  [
    ['13-feat-c', 'abcd/effg/hffi/jklm'],
    ['13-211', 'aabc/aade/fghi/jklm'],
    ['13-112', 'abcd/efgh/ijkk/lmkk'],
    ['13-left-right', 'abcd/aefg/ahij/akll/ammm'],
    ['13-tri-center', 'aabb/aabb/ccde/fghi/jklm'],
    ['13-grid-varied', 'aabc/defg/dhij/klmj'],
    ['13-tall-center', 'aabc/aade/aafg/aahi/jklm'],
    ['13-horizon', 'abcd/eeee/eeee/fghi/jklm'],
  ],
  [
    ['14-g7x2', 'ab/cd/ef/gh/ij/kl/mn'],
    ['14-g4x4r', 'abcd/effg/hiij/klmn'],
    ['14-g4x4c', 'abcd/efgh/ifgj/klmn'],
    ['14-quad-feature', 'abcd/efgh/ijkl/mnnn'],
    ['14-vertical-emphasis', 'abcd/aecf/ghij/klmn'],
    ['14-cross-center', 'aabc/defg/hijk/lmmn'],
    ['14-triple-row', 'aaaa/aaaa/bbcc/defg/hijk/lmmn'],
  ],
  [
    ['15-g5x3', 'abc/def/ghi/jkl/mno'],
    ['15-g4x4c', 'abcd/effg/hijk/lmno'],
    ['15-g4x4f', 'abcd/efgh/ijkl/mnoo'],
    ['15-triple-focus', 'aabb/cdee/fgee/hijk/lmno'],
    ['15-center-emphasis', 'abcd/efgh/iijk/lmno'],
    ['15-wide-landscape', 'aabbcc/defghi/jklmno'],
    ['15-cluster-center', 'abcd/efgh/iijk/lmno'],
    ['15-mixed-frames', 'aabb/cdee/fgee/hijk/lmno'],
  ],
  [
    ['16-g4x4', 'abcd/efgh/ijkl/mnop', '十六宫格'],
  ],
]

function createPreset(preset: Preset, imageCount: number, index: number): PresetTemplate {
  const [id, description, name = `${imageCount} 图布局 ${index + 1}`] = preset
  const rows = description.split('/')
  const grid = { rows: rows.length, columns: rows[0]!.length }
  const bounds = new Map<string, { top: number; left: number; bottom: number; right: number }>()

  rows.forEach((row, rowIndex) => {
    Array.from(row).forEach((letter, columnIndex) => {
      const rect = bounds.get(letter)
      if (rect) {
        rect.left = Math.min(rect.left, columnIndex)
        rect.right = Math.max(rect.right, columnIndex + 1)
        rect.bottom = rowIndex + 1
      } else {
        bounds.set(letter, { top: rowIndex, left: columnIndex, bottom: rowIndex + 1, right: columnIndex + 1 })
      }
    })
  })

  return {
    id,
    name,
    imageCount,
    grid,
    ratio: 'any',
    slots: [...bounds.keys()].sort().map((letter, slotIndex) => {
      const { top, left, bottom, right } = bounds.get(letter)!
      return {
        id: `slot-${slotIndex + 1}`,
        x: left / grid.columns,
        y: top / grid.rows,
        width: (right - left) / grid.columns,
        height: (bottom - top) / grid.rows,
      }
    }),
  }
}

export const PRESET_LAYOUT_GROUPS = PRESETS_BY_IMAGE_COUNT.map((presets, index) => ({
  imageCount: index + 1,
  templates: presets.map((preset, presetIndex) => createPreset(preset, index + 1, presetIndex)),
}))
