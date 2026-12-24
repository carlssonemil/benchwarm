const OTHER_PLAYERS = 5

const STEPS = [
  {
    slice: 1 / 6,
    title: 'Normal week',
    description: 'Everyone starts with the same size slice.',
  },
  {
    slice: 2 / 7,
    title: 'Missed one match',
    description: "Alex's slice is twice as big next time.",
  },
  {
    slice: 1,
    title: 'Missed two in a row',
    description: 'Alex is guaranteed a spot. No spin needed.',
  },
]

/** Shows how one player's slice grows as they miss matches. */
export function FairnessRule() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold tracking-tight">How the wheel stays fair</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STEPS.map(step => (
          <div
            key={step.title}
            className="flex flex-col items-center gap-4 rounded-xl border bg-card px-5 py-6 text-center"
          >
            <SliceWheel slice={step.slice} />

            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Point on a circle of radius 48 around (50, 50); 0 is 12 o'clock, 1 is a full turn. */
function rim(turn: number): string {
  const angle = turn * 2 * Math.PI
  return `${(50 + 48 * Math.sin(angle)).toFixed(2)} ${(50 - 48 * Math.cos(angle)).toFixed(2)}`
}

/** One highlighted slice, centred under the pointer; everyone else stays grey. */
function SliceWheel({ slice }: { slice: number }) {
  const start = -slice / 2
  const dividers = slice === 1
    ? []
    : Array.from({ length: OTHER_PLAYERS + 1 }, (_, i) => slice / 2 + (i * (1 - slice)) / OTHER_PLAYERS)

  return (
    <svg viewBox="0 -8 100 108" className="w-32" aria-hidden="true">
      <circle cx="50" cy="50" r="48" className={slice === 1 ? 'fill-indigo-500' : 'fill-muted'} />
      {slice < 1 && (
        <path
          d={`M50 50L${rim(start)}A48 48 0 0 1 ${rim(slice / 2)}Z`}
          className="fill-indigo-500"
        />
      )}
      <g className="stroke-muted-foreground/50 dark:stroke-white/85" strokeWidth="1.5" fill="none">
        {dividers.map(turn => <path key={turn} d={`M50 50L${rim(turn)}`} />)}
        <circle cx="50" cy="50" r="48" />
      </g>
      <circle cx="50" cy="50" r="6.5" fill="white" className="stroke-black/15" />
      <path d="M43 -6h14L50 7z" className="fill-red-500 stroke-white" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
