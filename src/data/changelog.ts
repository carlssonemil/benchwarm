export type ChangelogEntry = {
  date: string
  title: string
  description: string | string[]
}

export const changelog: ChangelogEntry[] = [
  {
    date: '2026-12-24',
    title: 'New landing page and match view',
    description: [
      'The Matches tab now opens with your next match: the wheel, everyone\'s chance to play, and one button to pick the lineup.',
      'Later matches and a recap of the last one sit below it.',
      'Try a real draw on the landing page: add your own names, spin, and save the players and lineup as a team.',
      'Your teams on the landing page show their next match and whether the lineup is picked.',
    ],
  },
  {
    date: '2026-12-24',
    title: 'Clearer lineup picking',
    description: [
      'See each player\'s chance to play as a percentage before you spin, and why some have a bigger slice.',
      'One "Save lineup" button replaces three confirmation steps.',
      'Drawing again or closing before saving now asks first, so you don\'t lose a lineup by accident.',
      '"Mark as played" is a button on the match card from match day.',
      'Player edit buttons on the roster are always visible.',
      'Fixed teams with no planned match being shown as still setting up.',
    ],
  },
  {
    date: '2026-04-08',
    title: 'Player avatars, Steam profiles & GIF export',
    description: [
      'Players now have avatars — link a Steam profile by ID or URL to auto-fetch the avatar and display name, or set a custom image URL manually.',
      'Avatars appear throughout the app: roster, match wizard, history, and stats.',
      'Steam avatars refresh in the background once a day.',
      'After all picks are made, download a GIF of the full spin sequence to share in Discord.',
    ],
  },
  {
    date: '2026-03-30',
    title: 'No-show & replacement updates',
    description: [
      'Players can be marked as no-shows or replacements directly on a match.',
      'Replacements now count toward match history for fair sit-out calculations.',
      'Streamlined the spin flow — "Next pick" and spin are now a single click.',
      'Fixed a bug with the "Go to Roster" button.',
      'Various stats table and mobile layout improvements.',
    ],
  },
  {
    date: '2026-03-27',
    title: 'UI & navigation updates',
    description: [
      'Team onboarding flow added so new teams can get set up quickly.',
      'Season cards and the history tab got a visual refresh.',
      'History match cards are now fully clickable.',
      'Roster is now sorted alphabetically.',
      'Tabs are mobile responsive.',
      'Fixed a tab-switching flicker and a cursor style issue.',
    ],
  },
  {
    date: '2026-03-26',
    title: 'Initial release',
    description: 'Benchwarm is live! Weighted spin-the-wheel lineup picker for sports teams.',
  },
]
