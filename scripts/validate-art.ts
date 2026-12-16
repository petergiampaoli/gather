import { CHAR_TEMPLATE, WORLD, charFrames, charPalette } from '../src/art/world';
import { gridWidth, validateGrid, type Grid } from '../src/art/pixel';

const issues: string[] = [];

for (const [name, def] of Object.entries(WORLD)) {
  def.frames.forEach((f, i) => {
    issues.push(...validateGrid(`world:${name}[${i}]`, f, def.palette));
  });
  const widths = new Set(def.frames.map((f) => gridWidth(f)));
  const heights = new Set(def.frames.map((f: Grid) => f.length));
  if (widths.size > 1 || heights.size > 1) {
    issues.push(`world:${name} frame size mismatch: ${[...widths]}x${[...heights]}`);
  }
}

const testPalette = charPalette({
  hair: '#7a5236',
  hairShade: '#4e3420',
  skin: '#d8a26e',
  skinShade: '#b37b4f',
  tunic: '#6d8a5b',
  tunicShade: '#48603c',
  pants: '#4a3a2c',
  pantsShade: '#33281e',
});

issues.push(...validateGrid('char', CHAR_TEMPLATE, testPalette));
const cf = charFrames({
  hair: '#7a5236',
  hairShade: '#4e3420',
  skin: '#d8a26e',
  skinShade: '#b37b4f',
  tunic: '#6d8a5b',
  tunicShade: '#48603c',
  pants: '#4a3a2c',
  pantsShade: '#33281e',
});
for (const [kind, frames] of Object.entries(cf)) {
  frames.forEach((f, i) => issues.push(...validateGrid(`char:${kind}[${i}]`, f, testPalette)));
}

if (issues.length === 0) {
  console.log('Art validation passed: no issues.');
} else {
  console.log(`${issues.length} issue(s):`);
  for (const s of issues) console.log(' - ' + s);
  process.exitCode = 1;
}
