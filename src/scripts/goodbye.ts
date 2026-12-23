const stops = [
  {
    name: 'Office', x: 32, y: 19,
    lines: ['It’s getting late. You’d like to be in the car in ten minutes. I grew up in the Midwest, so you’d better start saying goodbye now.'],
    choices: ['Slap both knees. “Welp.”', '“Real quick, what’s humming in the closet?”'],
    cost: [1, 29],
  },
  {
    name: 'Front door', x: 69, y: 23,
    lines: [
      '“Well, it sure was good to see you.” While you look for your shoes, I come back with a radio and a screwdriver.',
      'By the time I’m done explaining what happened to core 12, you’ve found your shoes. I’ve found a radio and a screwdriver.',
    ],
    choices: ['“What’s under the rubber feet?”', '“I’d better get going.”'],
    cost: [22, 2],
  },
  {
    name: 'Porch', x: 95, y: 36,
    lines: [
      'Screws! We get the radio back together with one to spare. Out on the porch, a tennis ball rolls slowly toward your foot.',
      'You’re almost clear of the porch when a tennis ball rolls up against your shoe.',
    ],
    choices: ['Throw it. Just once.', 'Roll it back inside and close the door.'],
    cost: [16, 1],
  },
  {
    name: 'Driveway', x: 130, y: 33,
    lines: [
      'Sixteen throws later, you’re at the car. I’ve followed you down the driveway because I’ve got one last thing to show you on my phone.',
      'Both dogs watch through the window. I follow you down the driveway, digging my phone out of my pocket. “Hang on, I’ve gotta show you something.”',
    ],
    choices: ['“Send it to me!”', 'Take a look. The car can wait.'],
    cost: [2, 14],
  },
  {
    name: 'Driver’s seat', x: 165, y: 31,
    lines: [
      'I send you a link to a website where you can pull the plug on some guy’s server. You roll down the window to wave goodbye.',
      'I pull up Sunroof to show you a picture. I’ve set it to open tomorrow. “Tell you what, just swing by in the morning.”',
    ],
    choices: ['“So what’s everybody doing tomorrow?”', 'Wave. Put it in drive.'],
    cost: [26, 1],
  },
];

export function visit(path: number[]) {
  const minutes = path.reduce((total, choice, i) => total + stops[i].cost[choice], 0);
  const stop = stops[path.length];
  const last = path.at(-1) ?? 0;
  if (stop) return { ...stop, minutes, text: stop.lines[last], done: false };
  const [name, text] = minutes <= 10
    ? ['Clean getaway', 'Seven minutes. I’m still standing in the driveway waving. You’ve probably crossed State Line by now.']
    : minutes < 60
      ? ['A quick goodbye', 'You make it to the end of the block before I text you. “Did you get home okay?”']
      : minutes < 100
        ? ['Practically family', path[1] === 0
            ? 'You’re halfway home when you notice the extra screw in your pocket. Please hang on to that.'
            : 'You’re halfway home when I call to see if you made it home yet. We talk the rest of the way.']
        : ['See you tomorrow', 'We settle on a time for tomorrow. I walk back inside and my wife asks if you’re still here.'];
  return { name, minutes, text, done: true, x: 165, y: 31, choices: ['Try another route', 'Back to the office'] };
}

export function goodbye() {
  const panel = document.querySelector<HTMLDialogElement>('#goodbye')!;
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>('.replies button')];
  const restart = document.getElementById('retry')!;
  const path: number[] = [];
  function render() {
    const stage = visit(path);
    panel.classList.toggle('finished', stage.done);
    panel.style.setProperty('--x', stage.x + 'px');
    panel.style.setProperty('--y', stage.y + 'px');
    document.getElementById('place')!.textContent = stage.name;
    document.getElementById('elapsed')!.textContent = stage.minutes + ' min';
    document.getElementById('story')!.textContent = stage.text;
    buttons.forEach((button,i) => {
      button.querySelector('b')!.textContent = stage.choices[i];
      button.onclick = () => {
        if (stage.done && i === 1) return panel.close();
        if (stage.done) path.length = 0;
        else path.push(i);
        render();
      };
    });
    restart.hidden = stage.done;
    panel.scrollTop = 0;
  }
  restart.onclick = () => { path.length = 0; render(); buttons[0].focus(); };
  panel.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    if (e.key === '1' || e.key === '2') buttons[Number(e.key)-1].click();
  });
  render();
}
