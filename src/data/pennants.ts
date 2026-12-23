export const teams = [
  { id: 'chiefs', name: 'Chiefs', sport: 'Football', felt: '#bd192e', trim: '#ffbd39', ball: 'football', cheer: 'Thirteen seconds is plenty.' },
  { id: 'royals', name: 'Royals', sport: 'Baseball', felt: '#174b99', trim: '#e2be6e', ball: 'baseball', cheer: 'Meet you by the fountains.' },
  { id: 'current', name: 'KC Current', sport: 'Soccer', felt: '#ba2343', trim: '#64d9cc', ball: 'soccer', cheer: 'KC BABY!' },
  { id: 'sporting', name: 'Sporting KC', sport: 'Soccer', felt: '#173052', trim: '#94c4e5', ball: 'soccer', cheer: 'Save me a spot in the Cauldron.' },
  { id: 'mavericks', name: 'Mavericks', sport: 'Hockey', felt: '#ce5b23', trim: '#152840', ball: 'puck', cheer: 'Drop the puck in Independence!' },
  { id: 'monarchs', name: 'Monarchs', sport: 'Baseball', felt: '#202d46', trim: '#e83642', ball: 'baseball', cheer: 'See you in KCK. I’ll bring a glove.' },
  { id: 'comets', name: 'Comets', sport: 'Indoor soccer', felt: '#214999', trim: '#eb414b', ball: 'soccer', cheer: 'Off the boards and in!' },
] as const;

const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short' });
const rotation = ['chiefs', 'monarchs', 'current', 'royals', 'mavericks', 'comets', 'sporting'];

export function teamFor(choice: string | null, date = new Date()) {
  const slot = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday.format(date));
  return teams.find(team => team.id === choice) ?? teams.find(team => team.id === rotation[slot])!;
}
