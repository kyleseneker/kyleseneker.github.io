// Window shares use permanent keys, independent of the order on the dial.
export const songs = [
  {
    key: '1', name: 'West Bottoms', style: 'Piano & cello',
    title: 'Going Down', url: '/radio/west-bottoms.mp3', duration: 168,
    info: 'Somebody left a piano in an old freight elevator. We’ve been riding up and down all night.',
  },
  {
    key: '2', name: 'River Market', style: 'Marimba & synth',
    title: 'Exact Change', url: '/radio/river-market.mp3', duration: 168,
    info: 'The streetcar’s free. The bell will be stuck in your head all the way home.',
  },
  {
    key: 'vine', name: '18th & Vine', style: 'Swing jazz',
    title: 'One More Monday', url: '/radio/vine.mp3', duration: 166,
    info: 'It’s Monday at the Blue Room. You were going to stay for one tune. That was three bass solos ago.',
  },
  {
    key: 'crossroads', name: 'Crossroads', style: 'Lo-fi beats',
    title: 'Wet Paint', url: '/radio/crossroads.mp3', duration: 161,
    info: 'It’s First Friday and the bass drum is coming through the gallery wall.',
  },
  {
    key: 'strawberry-hill', name: 'Strawberry Hill', style: 'Folk waltz',
    title: 'Porch Lights', url: '/radio/strawberry-hill.mp3', duration: 168,
    info: 'A slow waltz for the walk uphill on the Kansas side of the river.',
  },
  {
    key: 'east-bottoms', name: 'East Bottoms', style: 'Electric blues',
    title: 'Bent Out of Shape', url: '/radio/east-bottoms.mp3', duration: 172,
    info: 'A long, bent guitar note out of the Garage at Knuckleheads.',
  },
  {
    key: 'westport', name: 'Westport', style: 'Dream pop',
    title: 'The Other Four', url: '/radio/westport.mp3', duration: 182,
    info: 'You go into Mills for one record. The other four follow you home.',
  },
  {
    key: 'plaza', name: 'The Plaza', style: 'Chamber pop',
    title: 'Small Wishes', url: '/radio/plaza.mp3', duration: 168,
    info: 'Loose change at the bottom of the fountain, lights all the way down Brush Creek.',
  },
] as const;

export const stations = [
  ...songs,
  { key: '3', name: 'Window seat', style: 'Rainfall', info: 'It’s raining hard enough to cancel plans. What a relief.' },
  { key: 'loop', name: 'Your loop', style: 'Eight steps', info: 'You’re on the air as far as the other desk.' },
] as const;

export const rainStation = stations.findIndex(s => s.key === '3');
export const loopStation = stations.findIndex(s => s.key === 'loop');

export function dialNumber(index: number) {
  return String(index + 1).padStart(2, '0');
}
