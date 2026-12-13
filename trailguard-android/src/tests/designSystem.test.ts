import { describe, expect, it } from 'vitest';
import { expedition } from '../theme/expedition';
import { bottomNavigationHeight, ui } from '../theme/ui';
function luminance(hex: string) {
  const [r,g,b] = hex.slice(1).match(/../g)!.map(value => {
    const channel = parseInt(value,16)/255;
    return channel <= 0.04045 ? channel/12.92 : ((channel+0.055)/1.055)**2.4;
  });
  return r*0.2126+g*0.7152+b*0.0722;
}
function contrast(a: string,b: string) { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
describe('Interface accessibility and safe-area metrics', () => {
  for (const [name,p] of Object.entries({light:expedition.light,dark:expedition.dark})) {
    it(`${name} body and secondary text meet AA on surfaces`,()=> {
      for (const background of [p.surface,p.raised,p.background]) {
        expect(contrast(p.text,background)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(p.muted,background)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(p.onAccent,p.accent)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('includes the bottom inset in navigation clearance on Android and iPhone',()=> {
    for (const inset of [0,16,34]) expect(bottomNavigationHeight(inset)).toBe(ui.control.tabBar+ui.control.tabGap+inset);
    expect(ui.control.target).toBeGreaterThanOrEqual(44);
  });
});
