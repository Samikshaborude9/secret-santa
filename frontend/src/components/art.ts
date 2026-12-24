// Static SVG illustrations (flat vector, one consistent style). Rendered via <Svg html=…/>.
export const santaSvg = (cls = '') => `<svg class="santa ${cls}" viewBox="0 0 120 150" aria-hidden="true">
<ellipse cx="60" cy="147" rx="38" ry="3" fill="#000" opacity=".15"/>
<ellipse cx="45" cy="141" rx="13" ry="7" fill="#182B40"/><ellipse cx="75" cy="141" rx="13" ry="7" fill="#182B40"/>
<g class="arm-l"><ellipse cx="26" cy="98" rx="10" ry="17" transform="rotate(22 26 98)" fill="#B82032"/><circle cx="20" cy="113" r="8" fill="#145C42"/></g>
<ellipse cx="60" cy="104" rx="38" ry="35" fill="#B82032"/>
<rect x="56" y="72" width="8" height="64" rx="3" fill="#fff"/>
<rect x="23" y="99" width="74" height="11" fill="#182B40"/>
<rect x="51" y="96.5" width="18" height="16" rx="3" fill="none" stroke="#F5D98B" stroke-width="3.5"/>
<path d="M27 128 Q60 142 93 128 L94 134 Q60 148 26 134Z" fill="#fff"/>
<g class="arm-r"><ellipse cx="96" cy="76" rx="10" ry="17" transform="rotate(-40 96 76)" fill="#B82032"/><circle cx="106" cy="62" r="8" fill="#145C42"/></g>
<circle cx="60" cy="52" r="27" fill="#FFD9BE"/>
<path d="M33 54c0 28 13 40 27 40s27-12 27-40c-7 9-17 11-27 11s-20-2-27-11z" fill="#fff"/>
<ellipse cx="52" cy="64" rx="9" ry="5" fill="#fff"/><ellipse cx="68" cy="64" rx="9" ry="5" fill="#fff"/>
<ellipse cx="60" cy="59" rx="5" ry="4" fill="#F4A48A"/>
<g class="eyes"><ellipse cx="50" cy="49" rx="3.3" ry="3.8" fill="#182B40"/><ellipse cx="70" cy="49" rx="3.3" ry="3.8" fill="#182B40"/><circle cx="51.3" cy="47.6" r="1.1" fill="#fff"/><circle cx="71.3" cy="47.6" r="1.1" fill="#fff"/></g>
<circle cx="42" cy="58" r="5" fill="#FF9AA2" opacity=".7"/><circle cx="78" cy="58" r="5" fill="#FF9AA2" opacity=".7"/>
<path d="M33 38 C36 8 84 8 87 38Z" fill="#B82032"/>
<path d="M80 20 Q102 14 104 38" stroke="#B82032" stroke-width="12" stroke-linecap="round" fill="none"/>
<circle cx="104" cy="42" r="8" fill="#fff"/>
<rect x="29" y="32" width="62" height="13" rx="6.5" fill="#fff"/></svg>`;

export const snowmanSvg = () => `<svg class="snowman" viewBox="0 0 90 110" aria-hidden="true">
<circle cx="45" cy="80" r="26" fill="#fff" stroke="#d6e4ef" stroke-width="3"/><circle cx="45" cy="40" r="20" fill="#fff" stroke="#d6e4ef" stroke-width="3"/>
<g class="eyes"><circle cx="38" cy="37" r="2.6" fill="#182B40"/><circle cx="52" cy="37" r="2.6" fill="#182B40"/></g>
<path d="M45 42 l12 3 -12 3z" fill="#F08A24"/><path d="M28 56 q17 8 34 0" stroke="#B82032" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M58 56 l4 20" stroke="#B82032" stroke-width="7" stroke-linecap="round"/>
<rect x="30" y="14" width="30" height="7" rx="3.5" fill="#145C42"/><rect x="35" y="0" width="20" height="17" rx="4" fill="#145C42"/></svg>`;

export const deerHeadSvg = () => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 30 l-8 -22 m8 22 l-16 -10 M70 30 l8 -22 m-8 22 l16 -10" stroke="#6b3f22" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="24" cy="44" rx="7" ry="12" transform="rotate(-40 24 44)" fill="#7a4a2c"/><ellipse cx="76" cy="44" rx="7" ry="12" transform="rotate(40 76 44)" fill="#7a4a2c"/><ellipse cx="50" cy="60" rx="28" ry="30" fill="#9A6440"/><ellipse cx="50" cy="76" rx="18" ry="14" fill="#C99A72"/><circle cx="40" cy="52" r="4" fill="#182B40"/><circle cx="60" cy="52" r="4" fill="#182B40"/><circle cx="41.5" cy="50.5" r="1.3" fill="#fff"/><circle cx="61.5" cy="50.5" r="1.3" fill="#fff"/><circle class="nose-glow" cx="50" cy="70" r="8" fill="#ff3b4e"/><circle cx="32" cy="64" r="4" fill="#FF9AA2" opacity=".6"/><circle cx="68" cy="64" r="4" fill="#FF9AA2" opacity=".6"/></svg>`;

const deer = (lead: boolean) => `<g class="deer">
<g><path class="leg l1" d="M-14 6 l-3 16"/><path class="leg l2" d="M-6 7 l1 16"/><path class="leg l3" d="M10 7 l-2 16"/><path class="leg l4" d="M17 6 l3 15"/></g>
<path d="M-22 -4 q-9 -6 -7 4" fill="#C99A72"/>
<ellipse cx="0" cy="0" rx="23" ry="11" fill="#9A6440"/><ellipse cx="2" cy="5" rx="15" ry="5" fill="#C99A72"/>
<path d="M14 -6 Q20 -14 26 -17" stroke="#9A6440" stroke-width="10" stroke-linecap="round" fill="none"/>
<path d="M25 -26 l-4 -10 m4 10 l4 -10 m-2 4 l6 -3 m-11 1 l-6 -2" stroke="#6b3f22" stroke-width="2.4" stroke-linecap="round" fill="none"/>
<circle cx="28" cy="-20" r="8.5" fill="#9A6440"/><ellipse cx="35" cy="-17" rx="6" ry="4.6" fill="#C99A72"/>
<circle cx="27.5" cy="-23" r="1.7" fill="#182B40"/>
<circle class="${lead ? 'nose-glow' : ''}" cx="40.5" cy="-18" r="${lead ? 3.9 : 2.6}" fill="${lead ? '#ff3b4e' : '#3a2416'}"/>
<rect x="-6" y="-11" width="5" height="22" rx="2" fill="#B82032"/><circle cx="-3.5" cy="-1" r="2.3" fill="#F5D98B"/></g>`;

export const sleighSvg = () => `<svg viewBox="0 0 300 100" aria-hidden="true"><g>
<path d="M112 46 Q160 34 196 44 M118 50 Q190 40 256 38" stroke="#F5D98B" stroke-width="1.6" fill="none"/>
<g transform="translate(200 52)">${deer(false)}</g><g transform="translate(258 44)">${deer(true)}</g>
<path d="M18 80 H112 Q128 80 128 66" stroke="#F5D98B" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M18 80 q-14 0 -12 -12" stroke="#F5D98B" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M30 36 Q22 10 44 8 Q62 10 58 36Z" fill="#8a5a2b"/><rect x="34" y="10" width="14" height="12" rx="2" fill="#2F6FA8"/><rect x="44" y="4" width="12" height="12" rx="2" fill="#F5D98B"/>
<circle cx="88" cy="26" r="12" fill="#FFD9BE"/><path d="M76 28 q12 18 24 0 q-12 6 -24 0z" fill="#fff"/>
<path d="M76 22 Q80 4 98 14 L100 22Z" fill="#B82032"/><circle cx="100" cy="13" r="3.5" fill="#fff"/><rect x="74" y="20" width="27" height="5" rx="2.5" fill="#fff"/>
<circle cx="84" cy="26" r="1.5" fill="#182B40"/><circle cx="92" cy="26" r="1.5" fill="#182B40"/>
<path d="M24 74 Q16 42 30 36 L104 36 Q118 38 118 54 L118 64 Q118 74 106 74Z" fill="#B82032"/>
<path d="M28 46 H112" stroke="#F5D98B" stroke-width="3"/><circle cx="70" cy="60" r="5" fill="#F5D98B"/></g></svg>`;

export const moonSvg = () => `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="#FFF1C4"/><circle cx="38" cy="36" r="8" fill="#F5E2A6"/><circle cx="84" cy="84" r="10" fill="#F5E2A6"/><circle cx="78" cy="30" r="5" fill="#F5E2A6"/>
<path d="M40 60q6 6 12 0M68 60q6 6 12 0" stroke="#182B40" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<circle cx="38" cy="72" r="6" fill="#FFB3B3" opacity=".75"/><circle cx="82" cy="72" r="6" fill="#FFB3B3" opacity=".75"/>
<path d="M55 74q5 5 10 0" stroke="#182B40" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;

export const BULB_COLORS = ['#ff5a6e', '#F5D98B', '#58d6a0', '#7cc4ff', '#ffb067'];

/** Hanging fairy-light string for a given width. */
export function lightsSvgInner(W: number) {
  const seg = W < 700 ? 150 : 220, sag = 24, n = Math.ceil(W / seg);
  let d = 'M0 6', b = '', k = 0;
  for (let i = 0; i < n; i++) {
    const x0 = i * seg, x1 = x0 + seg;
    d += ` Q${x0 + seg / 2} ${6 + sag * 2} ${x1} 6`;
    for (let j = 1; j <= 4; j++) {
      const t = j / 5, x = x0 + seg * t, y = 6 + 4 * sag * t * (1 - t), slope = (4 * sag * (1 - 2 * t)) / seg, ang = Math.atan(slope) * 57.3;
      b += `<g class="bulb" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})" style="--c:${BULB_COLORS[k % 5]};--d:${(k % 5) * 0.35}s"><rect x="-3.5" y="-1" width="7" height="7" rx="1.5" fill="#33414f"/><path d="M0 5 C 8 9 8 21 0 25 C -8 21 -8 9 0 5Z" fill="var(--c)"/></g>`;
      k++;
    }
  }
  return `<path d="${d}" fill="none" stroke="#0d1826" stroke-width="2.5"/>${b}`;
}

/** Snowy night village skyline. Windows are randomised once per call. */
export function villageSvgInner() {
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const G = 236, H = [[40, 110, 86], [210, 84, 118], [360, 130, 78], [560, 92, 136], [740, 120, 92], [930, 86, 124], [1090, 140, 88], [1300, 96, 112]];
  let s = `<path d="M0 200 Q200 150 420 186 T860 180 T1440 170 V270H0Z" fill="#1d3550"/>`;
  [150, 320, 500, 690, 880, 1040, 1250, 1400].forEach((x, i) => {
    const h = 46 + (i % 3) * 16;
    s += `<g transform="translate(${x} ${G})"><path d="M0 ${-h} L${h * 0.32} 0 H${-h * 0.32}Z" fill="#0f3b2c"/><path d="M0 ${-h} L${h * 0.14} ${-h * 0.55} H${-h * 0.14}Z" fill="#e8f1f7"/></g>`;
  });
  H.forEach(([x, w, h], k) => {
    const top = G - h, peak = top - w * 0.42, cx = x + w * 0.72;
    s += `<rect x="${cx - 7}" y="${peak + w * 0.12}" width="14" height="${w * 0.3}" fill="#18293d"/>`;
    s += `<circle class="smoke" cx="${cx}" cy="${peak + w * 0.1}" r="7" fill="#c9d6e3" style="animation-delay:${k * 0.7}s"/><circle class="smoke" cx="${cx}" cy="${peak + w * 0.1}" r="5" fill="#c9d6e3" style="animation-delay:${k * 0.7 + 2}s"/>`;
    s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${k % 2 ? '#223A55' : '#27425f'}"/>`;
    s += `<path d="M${x - 10} ${top + 2} L${x + w / 2} ${peak} L${x + w + 10} ${top + 2}Z" fill="#16273a"/>`;
    s += `<path d="M${x - 10} ${top + 2} L${x + w / 2} ${peak} L${x + w + 10} ${top + 2}" stroke="#eef4f8" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (let r = 0; r < Math.floor(h / 40); r++) for (let c = 0; c < Math.max(1, Math.floor(w / 42)); c++)
      s += `<rect class="w" x="${x + 12 + c * 40}" y="${top + 14 + r * 38}" width="18" height="20" rx="3" fill="${Math.random() < 0.8 ? '#F5D98B' : '#3a5372'}" style="animation-delay:-${rnd(0, 4)}s"/>`;
  });
  s += `<path d="M0 232 Q180 214 360 228 T720 226 T1080 228 T1440 224 V270H0Z" fill="#e6eef5"/><path d="M0 252 Q240 236 480 250 T960 248 T1440 246 V270H0Z" fill="#F7F3E9"/>`;
  return s;
}
