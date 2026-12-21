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

// The deck is clipped along the same cubic the tyres use. Its two ends are
// left open so adjoining girders read as one continuous span.
export function curvedDeck(curve, family, trestle) {
  const {a, b, c1, c2} = curve;
  const w = b.x - a.x, base = Math.min(a.y,b.y);
  const y0 = a.y - base, y1 = b.y - base;
  const band = (top, bottom, fill) => `<path fill="${fill}" d="M0 ${y0+top}
    C${w/3} ${c1-base+top} ${2*w/3} ${c2-base+top} ${w} ${y1+top}
    v${bottom-top} C${2*w/3} ${c2-base+bottom} ${w/3} ${c1-base+bottom} 0 ${y0+bottom}Z"/>`;
  const timber = family === "timber" || family === "rope";
  const truss = family === "truss";
  const girder = timber ? ["#ffcc6a","#d67924","#9c3d12","#602711"] :
    truss ? ["#ffda8c","#ff7547","#bd3320","#732438"] : ["#90ddff","#397bb4","#244a83","#192b5a"];
  const count = Math.max(1, Math.round(w/(timber ? 22 : 36)));
  const step = w/count;
  const details = repeat(count, i => {
    const x = i*step, mid = x+step/2;
    const y = curve.at(mid+a.x)-base;
    const slope = (curve.at(a.x+x+step)-curve.at(a.x+x))/step;
    const surface = timber ? `<path d="M0 5V36" stroke="#7c3819" stroke-width="1.4"/>
      <path d="M1.5 5V36" stroke="#fff0b3" stroke-width="1.5"/>
      <path d="M6 8q-3 9 0 22M${step-4} 13q2 7 0 17" stroke="#a8541a" opacity=".58" fill="none"/>
      ${i%3===1 ? '<ellipse cx="10" cy="17" rx="2" ry="4" stroke="#b86618" fill="none"/>' : ""}
      ${rivet(step/2,8,1.5)}${rivet(step/2,33,1.5)}` :
      `<path d="M6 20H${step-6}" stroke="#ffde67" stroke-width="4" stroke-linecap="round"/>`;
    return `<g transform="translate(${mid} ${y}) skewY(${Math.atan(slope)*180/Math.PI}) translate(${-step/2} 0)">
      ${surface}
      ${timber ? '<path d="M2 50q9 -3 17 0" fill="none" stroke="#ffc46a" opacity=".62"/>' :
        `<path d="M0 45l${step/2} 11 ${step/2} -11" stroke="#152e53" fill="none" stroke-width="5"/>
         <path d="M0 44l${step/2} 11 ${step/2} -11" stroke="${truss ? "#ffab57" : "#92daff"}" fill="none" stroke-width="2.6"/>`}
      ${i%2===0 ? rivet(step/2,51,2.2) : ""}
    </g>`;
  });
  const arch = trestle ? `<path d="M0 114 Q${w/2} -5 ${w} 114" stroke="#642c12" stroke-width="18" fill="none"/>
    <path d="M0 114 Q${w/2} -5 ${w} 114" stroke="#ec9032" stroke-width="11" fill="none"/>
    <path d="M0 110 Q${w/2} -9 ${w} 110" stroke="#ffde80" stroke-width="3" fill="none"/>
    ${[0,w].map(x=>`<g transform="translate(${x} 0)"><rect x="-9" y="54" width="18" height="66" fill="url(#girder)" stroke="#56250c" stroke-width="2"/>
      <rect x="-13" y="103" width="26" height="19" rx="3" fill="#975221" stroke="#542610" stroke-width="2"/>${rivet(0,113,4)}</g>`).join("")}` : "";
  const h = Math.abs(y1-y0) + (trestle ? 125 : 65);
  // Raised guardrail on the far edge, leaving the wheel track unobstructed.
  const posts = Math.max(2, Math.round(w / 48));
  const rail = art(w, h+30, `<defs>${gradient("post",girder)}</defs>
    ${repeat(posts,i => {
      const x = (i+.5)*w/posts;
      const y = curve.at(a.x+x)-base;
      return `<g transform="translate(${x} ${y+8})">
        <rect x="-3.5" y="0" width="7" height="26" rx="2" fill="url(#post)" stroke="${timber ? "#622711" : "#12274f"}" stroke-width="1.6"/>
        <rect x="-5" y="-1" width="10" height="6" rx="2" fill="#ffd56a" stroke="${timber ? "#904119" : "#263969"}" stroke-width="1.6"/></g>`;
    })}
    ${band(13,19,timber ? "#672911" : "#172950")}${band(14,17,timber ? "#f99a32" : truss ? "#ff7d39" : "#8bd7ff")}
    ${band(21,23,timber ? "#99511a" : "#455f83")}`);
  return { height:h, rail, src:art(w,h,`<defs>${pin}
    ${gradient("girder",girder)}</defs>${arch}
    ${band(0,63,timber ? "#512714" : "#172545")}
    ${band(2,40,timber ? "#ffbe60" : "#354164")}
    ${band(6,34,timber ? "#ffcc75" : "#3e4e75")}
    ${band(11,28,timber ? "#ffd282" : "#43557e")}
    ${band(41,60,girder[3])}${band(42,56,girder[2])}${band(43,50,girder[1])}
    ${band(2,4,timber ? "#fff3b4" : "#bceaff")}
    ${band(36,39,timber ? "#ffe396" : "#d2eeff")}
    ${band(41,44,timber ? "#ffb44c" : "#ffc244")}
    ${band(57,59,timber ? "#b55817" : truss ? "#fd6641" : "#4da9dc")}
    ${details}`) };
}

export function timberDeck(width, trestle) {
  return curvedDeck({a:{x:0,y:0}, b:{x:width,y:0}, c1:0, c2:0, at:()=>0}, "timber", trestle);
}

// Stays run along the far edge of the road. Use the same sockets for the artwork,
// the touch targets and the preview, without changing the level graph.
export const socketOffset = node => node.type === "joint" ? -12 : -ROAD.up;

// Spread the lower braces across the cap instead of terminating them in a single pin.
// Offsets are in stage units, shared by the scene and the SVG selection targets.
export function supportOffset(node, other) {
  if (node.type === "joint" && other.type !== "joint" && node.y > other.y)
    return { x: Math.sign(other.x - node.x) * 29, y: socketOffset(node) };
  if (other.type === "joint" && node.type !== "joint" && other.y > node.y)
    return { x: 0, y: 12 };
  return { x: 0, y: socketOffset(node) };
}

// Brushed I-beams for the material gauge in steel bridge levels.
export const steelStock = art(90,78,`<defs>${gradient("steel",["#edfcff","#93dcff","#4e75ac"])}</defs>
  ${[[4,42],[33,49],[17,20]].map(([x,y])=>`<g transform="translate(${x} ${y})" stroke="#132655" stroke-width="2.2" stroke-linejoin="round">
    <path d="M2 21L31 2H54L25 21Z" fill="#80adce"/>
    <path d="M14 4L43 -15V4L14 23Z" fill="#36689e"/>
    <path d="M25 0L54 -19V-13L25 6ZM25 20L54 1V7L25 26Z" fill="#759acb"/>
    <path d="M0 0L29 -19H54L25 0Z" fill="#d6f7ff"/>
    <path d="M0 0H25V6H16V20H25V26H0V20H9V6H0Z" fill="url(#steel)"/>
    <path d="M31 0L37 -4V16L31 20Z" stroke="#b55a10" fill="#ffca41"/></g>`).join("")}`);

const oak = gradient("oak", ["#ffda81","#ea9a43","#bf6325","#91401c","#773219"]);
const peg = (x,y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#643115" stroke="#ffca6d" stroke-width="1.1"/><circle cx="${x-0.7}" cy="${y-0.9}" r="1.75" fill="#f8b64f"/>`;
const binding = (x, half) => `<g transform="translate(${x} 16)">
  <rect x="-5" y="${-half-1}" width="10" height="${2*half+2}" rx="2" fill="#683412"/>
  ${repeat(3, i => `<path d="M${i*3-3} ${-half}l-1 ${half*2}" stroke="#ffcc71" stroke-width="2" stroke-linecap="round"/>`)}
</g>`;

// Carved wooden braces, with a thicker post down the middle of each truss.
function timberBrace(length, mast) {
  const end = length + 16, half = mast ? 12 : 7, top = 16 - half;
  return art(length + 32, 32, `<defs>${oak}</defs>
    <rect x="9" y="${top}" width="${length+14}" height="${half*2}" rx="3" stroke="#582715" stroke-width="2.4" fill="url(#oak)"/>
    <path d="M10 ${top+2}H${end+4}" stroke="#ffe9a3" stroke-width="2"/>
    <path d="M24 16q${length*.24} -4 ${length*.47} 0T${end-8} 16 M30 19Q${end*.5} 17 ${end-20} 20" fill="none" stroke="#783614" stroke-width="1.3" opacity=".67"/>
    <ellipse cx="${length*.38+16}" cy="16" rx="5" ry="1.9" fill="none" stroke="#994b19"/>
    ${binding(32,half)}${binding(end-16,half)}
    ${[16,end].map(x=>`<rect x="${x-9}" y="${top-2}" width="18" height="${half*2+4}" rx="4" fill="url(#oak)" stroke="#5d2b16" stroke-width="2"/>${peg(x,16)}`).join("")}`);
}

// End fittings stay centred on the same sockets as their touch targets.
export function supportArt(length, upright, family) {
  const end = length+16, mid = 16+length/2;
  if (family === "timber" || (family === "rope" && upright)) return timberBrace(length,upright);
  const rope = family === "rope", red = family === "truss";
  const ink = rope ? "#623316" : red ? "#66283a" : "#152b52";
  const paint = gradient("paint",red ? ["#ffdb94","#ff7046","#b52a19","#702135"] :
    rope ? ["#fff7bd","#ffcf58","#da7721","#87411d"] : ["#e1faff","#65c5ed","#3272b5","#203c81"]);
  const ferrules = [16,end].map(x=>`<g transform="translate(${x} 16)">
    <circle r="10" fill="url(#paint)" stroke="${ink}" stroke-width="2.4"/>
    ${rivet(0,0,4.2)}</g>`).join("");
  let shaft;
  if (upright) {
    shaft = `<path d="M10 7L${end} 2V30L10 25Z" stroke="${ink}" stroke-width="2.6" fill="url(#paint)"/>
      <path d="M24 11L${end-9} 7V11L24 14Z" fill="#fff4c5" opacity=".78"/>
      <path d="M22 21L${end-9} 25" stroke="${ink}" stroke-width="2" opacity=".5"/>
      ${[16,end-6].map(x=>`<rect x="${x-7}" y="2" width="14" height="28" rx="3" fill="url(#paint)" stroke="${ink}" stroke-width="2"/>
       <path d="M${x+4} 3V29" stroke="#ffe17c" stroke-width="3"/>`).join("")}`;
  } else if (red) {
    const steps = Math.max(2,Math.round(length/28));
    const frame = `M16 8H${end}M16 24H${end}M16 24` +
      repeat(steps,i => `L${16+(i+.5)*length/steps} 8L${16+(i+1)*length/steps} 24`);
    shaft = `<g stroke-linejoin="round" fill="none"><path d="${frame}" stroke="${ink}" stroke-width="7"/>
       <path d="${frame}" stroke="#ff7946" stroke-width="4"/>
       <path d="M16 6H${end}M16 22H${end}" stroke="#ffda88" stroke-width="2"/></g>`;
  } else {
    const line = `M16 16Q${mid} ${rope ? 29 : 21} ${end} 16`;
    shaft = `<g fill="none"><path d="${line}" stroke="${ink}" stroke-width="${rope ? 12 : 9}"/>
      <path d="${line}" stroke="${rope ? "#d98224" : "#62a2d2"}" stroke-width="${rope ? 8 : 5}"/>
      <path d="${line}" transform="translate(0 -1.5)" stroke="${rope ? "#fff1a5" : "#edffff"}" stroke-width="2.5"/>
      ${rope ? repeat(Math.floor((length-34)/7),i=>{
        const x = 34+i*7, f = (x-16)/length;
        return `<path d="M${x-2} ${12+26*f*(1-f)}l4 8" stroke="#804015" stroke-width="1.8"/>`;
      }) : ""}</g>
      ${[30,end-14].map(x=>`<rect x="${x-6}" y="10" width="13" height="14" rx="3" fill="url(#paint)" stroke="${ink}" stroke-width="2"/>
        <path d="M${x} 10v14" stroke="#ffce57" stroke-width="3"/>`).join("")}`;
  }
  return art(length+32,32,`<defs>${paint}${pin}</defs>${shaft}${ferrules}`);
}

function concretePier(water) {
  const foot = water-16;
  return `<defs><linearGradient id="stone"><stop stop-color="#a3b9cb"/><stop offset=".18" stop-color="#fff8dc"/>
    <stop offset=".63" stop-color="#cbd5d8"/><stop offset=".65" stop-color="#8da6bf"/><stop offset="1" stop-color="#526992"/></linearGradient></defs>
    <g stroke="#324775" stroke-width="2.6" stroke-linejoin="round">
      <path d="M33 14H127V24Q102 32 102 50L109 ${foot+5}H51L58 50Q58 32 33 24Z" fill="url(#stone)"/>
      <rect x="26" y="7" width="108" height="16" rx="4" fill="url(#stone)"/>
      <path d="M39 23H121L110 31H50Z" fill="#445981" opacity=".63" stroke="none"/>
      <path d="M32 10H127" stroke="#fffbe4"/>
      <path d="M69 41L64 ${foot}M84 41V${foot}" stroke="#738da4" opacity=".65"/>
      <rect x="43" y="${foot-6}" width="74" height="11" rx="3" fill="url(#stone)"/>
      <rect x="34" y="${foot+4}" width="92" height="17" rx="4" fill="#698baf"/>
      <path d="M38 ${foot+7}H121" stroke="#bce9f6"/></g>`;
}

// One timber bent: a broad cap, a pair of piles, knee braces and reflected light at the waterline.
export function pierArt(height, concrete) {
  const water = height + 14;
  const legs = [-1,1].map(side => `<g transform="translate(80 0) scale(${side} 1)">
    <path d="M12 12H33L45 ${water+4}H21Z" fill="url(#post)" stroke="#542610" stroke-width="2.5"/>
    <path d="M16 18L26 ${water-7}M26 24Q22 ${water*.5} 37 ${water-5}" fill="none" stroke="#7d3616" stroke-width="2" opacity=".72"/>
    <path d="M15 16L24 ${water-6}" stroke="#ffd17a" stroke-width="2.5"/>
    <path d="M31 15L41 ${water}" stroke="#743112" stroke-width="3"/>
    <path d="M21 ${water-24}l22 -2 2 28H21Z" fill="#073b51" opacity=".38"/>
    <rect x="18" y="${water-21}" width="28" height="9" rx="2" fill="url(#oak)" stroke="#552510" stroke-width="2"/>
    <path d="M21 ${water+4}l4 16 13 5 8 -21Z" fill="#164962" opacity=".28"/>
  </g>`).join("");
  const braceTop = Math.min(38, height * .32);
  const cross = `M55 ${braceTop}L111 ${water-26}M105 ${braceTop}L49 ${water-26}`;
  const crossed = height > 85 ? `<path d="${cross}" fill="none" stroke="#5e2b13" stroke-width="13"/>
    <path d="${cross}" fill="none" stroke="#c2692c" stroke-width="8"/>
    ${peg(80,(water-26+braceTop)/2)}` : "";
  const knee = Math.min(49, height * .42);
  const knees = `M36 18L58 ${knee}M124 18L102 ${knee}`;
  return art(160, water+32, `<defs>${oak}
    <linearGradient id="post"><stop stop-color="#ffbd5b"/><stop offset=".4" stop-color="#d58032"/><stop offset="1" stop-color="#77341a"/></linearGradient>
    </defs>
    <ellipse cx="80" cy="${water+4}" rx="67" ry="11" fill="#064d73" opacity=".38"/>
    <ellipse cx="80" cy="${water+2}" rx="74" ry="13" stroke="#c2fbff" stroke-width="2" fill="none" opacity=".7"/>
    ${concrete ? concretePier(water) : `${legs}${crossed}
    <path d="${knees}" fill="none" stroke="#552611" stroke-width="16"/>
    <path d="${knees}" fill="none" stroke="#d98635" stroke-width="11"/>
    <rect x="27" y="6" width="106" height="19" rx="4" fill="url(#oak)" stroke="#5c2812" stroke-width="2.5"/>
    <path d="M30 9H130M35 13Q69 17 123 13" fill="none" stroke="#ffd587" stroke-width="1.6"/>
    ${[44,80,116].map(x=>peg(x,16)).join("")}`}
    <g transform="translate(0 ${water})">
      <path d="M22 0q20 -6 41 0t37 0 39 0v7q-28 7-60 4t-57-4Z" fill="#18cde2" opacity=".77"/>
      <path d="M15 0Q27 -3 38 0T65 0M92 1Q98 -3 112 0T143 0M40 9H59M90 7H128M49 18Q75 23 104 18" stroke="#ddffff" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    </g>`);
}

// The cab is the existing Junior sprite. The loaded tipper bed, chassis
// and tandem rear axle fill the extended wheelbase behind it.
export function tipperBed() {
  const rocks = [[113,91,66],[193,64,74],[269,80,60],[344,65,65],[412,89,57],[245,112,85],[326,99,63]];
  return art(800,364,`<defs>${pin}
    ${gradient("yellow",["#fff797","#ffc323","#fc8414","#d45405"])}
    ${gradient("inset",["#a94306","#ed7c0d","#ffb926"])}
    ${gradient("base",["#7487a2","#333449","#171831"])}
    </defs>
    <rect x="31" y="210" width="475" height="94" rx="16" fill="url(#base)" stroke="#151526" stroke-width="7"/>
    <rect x="297" y="251" width="139" height="47" rx="12" fill="url(#pin)" stroke="#252a45" stroke-width="6"/>
    <path d="M324 254V296M400 254V296" stroke="#343351" stroke-width="9"/>
    <rect x="12" y="245" width="32" height="39" rx="8" fill="#f23b17" stroke="#682712" stroke-width="5"/>
    ${rocks.map(([x,y,r])=>`<g transform="translate(${x} ${y}) scale(${r/60})">
      <path d="M-58 6L-43 -25L-7 -44L32 -35L61 5L48 46H-47Z" fill="#70758f" stroke="#353854" stroke-width="4"/>
      <path d="M-58 6L-43 -25L-7 -44L32 -35L7 -17L-28 -12Z" fill="#d1d9e5"/>
      <path d="M-28 -12L7 -17L31 6L12 42H-47Z" fill="#9bacc3"/>
      <path d="M7 -17L32 -35L61 5L31 6Z" fill="#515a77"/></g>`).join("")}
    <path d="M12 85L425 85L457 36H547V58H486L460 223Q458 238 440 238H75Q56 238 51 222Z"
      fill="url(#yellow)" stroke="#813305" stroke-width="7" stroke-linejoin="round"/>
    ${repeat(5,i=>`<g transform="translate(${48+i*79} 0) skewX(7)">
      <rect y="112" width="61" height="103" rx="8" fill="url(#inset)" stroke="#ffd453" stroke-width="6"/>
      <path d="M6 205V120H54" stroke="#b74c08" stroke-width="5" fill="none"/></g>`)}
    <path d="M14 80H422L452 30H555V52H468L439 102H14Q1 91 14 80Z" fill="url(#yellow)" stroke="#833713" stroke-width="6"/>
    <path d="M17 85H420M458 36H550" stroke="#fff8a8" stroke-width="6" stroke-linecap="round"/>
    <path d="M40 299Q40 233 109 233H234Q300 233 301 299" fill="#17152a" stroke="#373249" stroke-width="12"/>
    <path d="M37 283Q47 224 109 224H238Q297 224 307 283" fill="none" stroke="#f17711" stroke-width="16"/>
    <path d="M42 272Q52 222 109 222H238Q288 222 301 272" fill="none" stroke="#ffe177" stroke-width="5"/>
    ${[75,149,223,297,371].map(x=>rivet(x,92,5)).join("")}`);
}
