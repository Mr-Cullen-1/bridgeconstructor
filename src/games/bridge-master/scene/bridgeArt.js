// All distances are stage units. The node is on the near edge of the carriageway.
export const ROAD = { up: 38, down: 2, contact: -10 };
const gradient = (id, colors) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const art = (w, h, content) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${content}</svg>`)}`;
const rivet = (x, y, r = 2.6) =>
  `<circle cx="${x}" cy="${y}" r="${r}" stroke="#24304b" stroke-width="1.2" fill="url(#pin)"/>`;
const pin = gradient("pin", ["#fff", "#b1cce1", "#627493"]);
const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join("");

export function timberDeck(width, trestle) {
  const depth = ROAD.up + ROAD.down;
  const count = Math.max(1, Math.round(width / 24));
  const step = width / count;
  const mid = width / 2;
  const height = depth + (trestle ? 85 : 25);
  const planks = repeat(count, (i) => {
    const x = i * step;
    return `<g transform="translate(${x} 0)">
      <rect width="${step}" height="${depth}" rx="1" fill="url(#board)" stroke="#743313" stroke-width="1.4"/>
      <rect x="1" y="1" width="${step - 2}" height="${depth - 2}" fill="#ffda76" opacity="${[0.08,0.26,0,0.16,0.04][i % 5]}"/>
      <path d="M2 37V2H${step - 2}" fill="none" stroke="#fff0a2" stroke-width="1.5"/>
      <path d="M6 6q3 9 0 24M${step - 5} 35q-3 -14 0 -20M10 24q1 4 0 10" fill="none" stroke="#994517" opacity=".48"/>
      ${i % 3 === 1 ? '<ellipse cx="12" cy="14" rx="2.1" ry="4.2" fill="none" stroke="#b66021"/>' : ""}
      ${rivet(step / 2, 5, 1.5)}${rivet(step / 2, depth - 5, 1.5)}
    </g>`;
  });
  const braces = trestle ? `<g transform="translate(0 ${depth})">
    <path d="M6 12V77H${width - 6}V12M6 16L${mid} 75L${width - 6} 16" stroke="#502314" stroke-width="18" fill="none"/>
    <path d="M6 12V77H${width - 6}V12M6 16L${mid} 75L${width - 6} 16" stroke="#b96125" stroke-width="13" fill="none"/>
    <path d="M3 19V71H${width - 3}V19M7 12L${mid} 71L${width - 7} 12" stroke="#ffbd62" stroke-width="3" fill="none"/>
    <path d="M6 19L${mid} 78L${width - 6} 19M0 81H${width}" stroke="#7d3616" stroke-width="3" fill="none"/>
    ${[0,mid,width].map(x => `<g transform="translate(${x} 74)">
      <rect x="-12" y="-11" width="24" height="21" rx="3" fill="url(#iron)" stroke="#35293a" stroke-width="2"/>
      ${rivet(-6,1)}${rivet(6,1)}</g>`).join("")}
    </g>` : "";
  return { height, src: art(width, height, `<defs>${pin}
    ${gradient("board", ["#e49335","#ffcc72","#e99a41","#ffbe58"])}
    ${gradient("beam", ["#f3a345","#b85a1b","#8a3c17","#572312"])}
    ${gradient("iron", ["#b1bfd7","#54647f","#34415d"])}</defs>
    ${braces}<rect y="0" width="${width}" height="${depth + 22}" fill="#4f2515"/>
    ${planks}
    <rect y="${depth}" width="${width}" height="19" fill="url(#beam)"/>
    <path d="M0 40H${width}" stroke="#ffd580" stroke-width="2"/>
    <path d="M7 48Q${mid} 44 ${width - 6} 48M12 54L${mid} 52" stroke="#ffbb62" stroke-width="1.4" opacity=".56" fill="none"/>
    ${[0,width].map(x => `<g transform="translate(${x} 50)"><rect x="-10" y="-12" width="20" height="24" rx="3" fill="url(#iron)" stroke="#302336" stroke-width="2"/>${rivet(-5,0)}${rivet(5,0)}</g>`).join("")}`) };
}

export function steelGirder(width) {
  const n = Math.max(2, Math.round(width / 32));
  const step = (width - 24) / n;
  return art(width, 26, `<defs>${pin}${gradient("blue", ["#effbff","#82caff","#356ac4","#203e83"])}</defs>
    <rect x="8" y="3" width="${width - 16}" height="20" fill="#1b3c83" rx="4"/>
    ${repeat(n, i => `<path d="M${12 + i * step} 21l${step / 2} -16l${step / 2} 16" fill="none" stroke="#93c9ff" stroke-width="4"/>`)}
    ${[1,19].map(y => `<rect x="9" y="${y}" width="${width - 18}" height="6" fill="url(#blue)" stroke="#142e65"/>`).join("")}
    ${[13,width-13].map(x => `<circle cx="${x}" cy="13" r="12" fill="url(#blue)" stroke="#162657" stroke-width="2"/>${rivet(x,13,6)}`).join("")}`);
}
