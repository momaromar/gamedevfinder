import React, { useId } from 'react';

const palettes = {
  forest: ['#172735', '#496e68', '#a7dfb1', '#84b6a7', '#183c40', '#11272e', '#f6dc9e'],
  space: ['#171830', '#5b4b89', '#c6baff', '#9181ca', '#37345b', '#22223e', '#e6c0ff'],
  ocean: ['#112638', '#377b8e', '#a2e4de', '#6bb8c1', '#205866', '#123541', '#f2cfa4'],
  desert: ['#3b2941', '#c37e76', '#f3ccb0', '#dda18a', '#8e5c66', '#533c53', '#ffe6b8'],
};

export default function Artwork({ theme = 'forest', title, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const p = palettes[theme] || palettes.forest;
  return <svg className={`artwork ${className}`} viewBox="0 0 900 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${title || 'Original game concept'} — illustrated ${theme} landscape`}>
    <defs>
      <linearGradient id={`${uid}-sky`} x2="0" y2="1"><stop stopColor={p[0]} /><stop offset="1" stopColor={p[1]} /></linearGradient>
      <linearGradient id={`${uid}-mist`} x2="0" y2="1"><stop stopColor={p[2]} stopOpacity=".25" /><stop offset="1" stopColor={p[2]} stopOpacity="0" /></linearGradient>
      <radialGradient id={`${uid}-glow`}><stop stopColor={p[2]} stopOpacity=".25" /><stop offset="1" stopColor={p[2]} stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="900" height="400" fill={`url(#${uid}-sky)`} />
    <ellipse cx="640" cy="120" rx="230" ry="210" fill={`url(#${uid}-glow)`} />
    {Array.from({ length: 38 }, (_, i) => <circle key={i} cx={(i * 137 + 61) % 900} cy={(i * 47 + 13) % 240} r={i % 4 === 0 ? 1.6 : .8} fill={p[2]} opacity={.25 + (i % 4) * .15} />)}
    <circle cx="650" cy="100" r="41" fill={p[2]} opacity=".9" />
    <circle cx="637" cy="89" r="40" fill={p[1]} opacity=".7" />
    {theme === 'space' && <ellipse cx="650" cy="100" rx="75" ry="13" transform="rotate(-25 650 100)" fill="none" stroke={p[3]} strokeWidth="5" opacity=".65" />}
    <path d="M0 250 115 124 200 207 295 96 410 237 523 158 640 221 755 137 900 243V400H0Z" fill={p[3]} opacity=".25" />
    <path d="m0 279 142-98 137 103 130-87 114 54 151-97 122 101 104-49v194H0Z" fill={p[3]} opacity=".22" />
    <path d="M0 304q130-62 252-12t255-12q170-65 393 7v113H0Z" fill={p[4]} />
    <ellipse cx="490" cy="310" rx="360" ry="85" fill={`url(#${uid}-mist)`} />
    <path d="M515 264q-32 32 32 62t-75 74H312q212-58 154-79t49-57Z" fill={p[3]} opacity=".25" />
    {theme === 'forest' && <g>
      {[[-8, 75, 1.35], [90, 40, 1.1], [192, 130, .8], [725, 70, 1.1], [844, 0, 1.5]].map(([x, y, scale], i) => <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
        <path d="M0 275 19 127 24 10 34 10 40 142 67 275Z" fill={i % 2 ? p[4] : p[5]} />
        <path d="M27 140-12 100M30 100 65 62M31 69-2 35" stroke={p[5]} strokeWidth="8" />
        <ellipse cx="28" cy="28" rx="91" ry="53" fill={p[4]} /><ellipse cx="-8" cy="12" rx="80" ry="51" fill={p[5]} />
        <ellipse cx="64" cy="2" rx="55" ry="46" fill={p[5]} />
      </g>)}
      <path d="M326 300v-48l28-21 28 21v48Z" fill={p[5]} /><path d="m318 257 36-34 37 34Z" fill={p[3]} opacity=".8" /><rect x="346" y="271" width="15" height="29" rx="7" fill={p[6]} opacity=".9" />
    </g>}
    {theme === 'desert' && <g fill={p[4]}><path d="M125 301V127h42v37h21v137ZM688 291V139h27v-26h33v178Z" /><path d="M170 171q90-49 141 30v97h-21v-91q-64-48-100 0v91h-20Z" /></g>}
    {theme === 'space' && <g><path d="m295 276 45-73 49 73-46-17Z" fill={p[2]} opacity=".8" /><path d="m335 263 9 49 10-49" fill={p[6]} /><ellipse cx="655" cy="295" rx="100" ry="17" fill={p[5]} /><path d="m598 285 35-88h47l28 88Z" fill={p[4]} /><path d="M642 210h26v60h-26Z" fill={p[3]} opacity=".7" /></g>}
    {theme === 'ocean' && <g stroke={p[3]} fill="none" opacity=".7"><path d="M100 360q-35-70 0-120t-10-80M123 360q30-80-3-145M759 360q-33-65 0-114t0-78" strokeWidth="9" />{[180, 290, 480, 720].map((x, i) => <path key={x} d={`M${x} ${125 + i * 24}q14-13 29 0-15 13-29 0l-7-7v14Z`} fill={p[2]} stroke="none" />)}</g>}
    <path d="M0 355q99-52 210 0t207-1q136-40 240 0t243-27v73H0Z" fill={p[5]} />
    <g transform="translate(507 289)"><ellipse cy="39" rx="17" ry="4" fill={p[0]} opacity=".5" /><path d="m-6 10-6 23h25L6 10Z" fill={p[6]} /><circle cy="5" r="7" fill={p[6]} /><path d="M-4 32v10M5 32v10" stroke={p[6]} strokeWidth="3" /><path d="m11 17 14 10v13" stroke={p[6]} strokeWidth="2" /><circle cx="25" cy="34" r="5" fill={p[6]} /></g>
    {Array.from({ length: 15 }, (_, i) => <g key={i} transform={`translate(${(i * 83 + 21) % 900} ${337 + (i * 17) % 53})`}><path d="M0 15 3 2 7 15 13 5 10 19" fill={p[4]} /><circle cx="3" cy="1" r="2" fill={p[3]} opacity=".6" /></g>)}
  </svg>;
}
