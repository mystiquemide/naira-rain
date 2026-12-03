/** The money route as a payment-rail diagram: guests in, agent in the middle, naira and dollars out. */
export function Rail() {
  const mono = { fontFamily: "var(--font-plex-mono), monospace", fontSize: 13, fontWeight: 500 } as const;
  const Chip = ({ x, y, w, label, ink }: { x: number; y: number; w: number; label: string; ink?: boolean }) => (
    <g>
      <rect x={x} y={y} width={w} height={32} rx={2} fill={ink ? "#151515" : "#fff"} stroke={ink ? "#151515" : "#cbcac8"} />
      <text x={x + w / 2} y={y + 21} textAnchor="middle" fill={ink ? "#fff" : "#424242"} style={mono}>
        {label}
      </text>
    </g>
  );
  return (
    <>
      <svg className="hidden w-full md:block" viewBox="0 0 960 320" role="img" aria-label="Guests send USD₮ to the celebrant wallet. The agent converts the naira share and pays the DJ and MC, and the dollar share stays put.">
        <g fill="none" stroke="#29735c" strokeWidth={1.5}>
          <path d="M190 90 H340 V160 H410" />
          <path d="M190 160 H410" />
          <path d="M190 230 H340 V160" />
          <path d="M550 160 H620 V90 H770" />
          <path d="M550 160 H770" />
          <path d="M550 160 H620 V230 H770" />
        </g>
        <Chip x={40} y={74} w={150} label="Guest $2" />
        <Chip x={40} y={144} w={150} label="Guest $5" />
        <Chip x={40} y={214} w={150} label="Guest $1" />
        <rect x={410} y={110} width={140} height={100} fill="#151515" />
        <text x={480} y={152} textAnchor="middle" fill="#fff" style={{ ...mono, fontSize: 15 }}>
          NAIRA RAIN
        </text>
        <text x={480} y={176} textAnchor="middle" fill="#bae0cf" style={mono}>
          agent #10223
        </text>
        <Chip x={770} y={74} w={150} label="DJ · cNGN" />
        <Chip x={770} y={144} w={150} label="MC · cNGN" />
        <Chip x={770} y={214} w={150} label="Kept · USD₮" />
        <text x={265} y={190} textAnchor="middle" fill="#7b5953" style={mono}>
          USD₮
        </text>
        <text x={695} y={190} textAnchor="middle" fill="#7b5953" style={mono}>
          Textile FX
        </text>
      </svg>
      <svg className="w-full md:hidden" viewBox="0 0 320 400" role="img" aria-label="Guests send USD₮ to the celebrant wallet. The agent converts the naira share and pays the DJ and MC, and the dollar share stays put.">
        <g fill="none" stroke="#29735c" strokeWidth={1.5}>
          <path d="M60 52 V110 H160 V140" />
          <path d="M160 52 V140" />
          <path d="M260 52 V110 H160" />
          <path d="M160 240 V268 H60 V300" />
          <path d="M160 240 V300" />
          <path d="M160 240 V268 H260 V300" />
        </g>
        <Chip x={10} y={20} w={92} label="Guest $2" />
        <Chip x={114} y={20} w={92} label="Guest $5" />
        <Chip x={218} y={20} w={92} label="Guest $1" />
        <rect x={90} y={140} width={140} height={100} fill="#151515" />
        <text x={160} y={182} textAnchor="middle" fill="#fff" style={{ ...mono, fontSize: 14 }}>
          NAIRA RAIN
        </text>
        <text x={160} y={206} textAnchor="middle" fill="#bae0cf" style={mono}>
          agent #10223
        </text>
        <Chip x={10} y={300} w={92} label="DJ cNGN" />
        <Chip x={114} y={300} w={92} label="MC cNGN" />
        <Chip x={218} y={300} w={92} label="Kept USD₮" />
      </svg>
    </>
  );
}
