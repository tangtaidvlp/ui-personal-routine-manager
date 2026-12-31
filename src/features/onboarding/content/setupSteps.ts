export type SetupStep = 1 | 2 | 3

/** The three setup steps (F045, Web 22-24): the title and text of each, and its name under the phone's progress bar. */
export const SETUP_STEPS: ReadonlyArray<{ step: SetupStep; title: string; text: string; brief: string }> = [
  { step: 1, title: 'Set up your daily routine', text: 'This is your repeated daily routine', brief: 'Set up' },
  { step: 2, title: 'Do everything with Buddy support', text: 'Buddy helps everything in the apps, just tell him.', brief: 'Buddy helps' },
  { step: 3, title: "See how it's going", text: 'Milos keeps track, and Buddy tells you what he notices.', brief: 'Results' },
]
