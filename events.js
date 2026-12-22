// Event effects:
//   treasury       one-off cash
//   growth         a shock to growth that fades over the following months
//   lastingGrowth  a permanent change to where growth settles
//   approval       per-faction change that slowly fades
//   imfLoan        starts a loan repaid monthly (terms in balance.js)
//   hiddenEffects  applied but not shown to the player
const EVENTS = [
  {
    id: 'rich_fleeing',
    title: 'THE RICH PIGS ARE FLEEING!',
    summary: 'Comrade, the bourgeois reactionaries are fleeing our revolution! Economic growth is collapsing as the rich are taking their assets and leaving! How will we proceed?',
    trigger: 'first_budget',
    options: [
      {
        text: 'Seize their assets and throw them in jail before they escape!',
        effects: { treasury: 10000000, growth: -2.5, approval: { liberals: -10, conservatives: -20, nationalists: -20 } },
        hiddenEffects: {}
      },
      {
        text: "Allow them to leave... they'll come crawling back.",
        effects: {},
        hiddenEffects: { factionSize: { liberals: -2, conservatives: -2 } }
      },
      {
        text: "Let's make new friends - offer business leaders cushy jobs in government.",
        effects: { growth: 2.5, approval: { conservatives: 10, nationalists: 10, revolutionaries: -10 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'union_raise',
    title: 'THE UNION LEADERS NEED A RAISE!',
    summary: "Comrade, the General Secretaries of our trade unions say that they can't afford new shoes for their children. Perhaps we could find some spare cash to support our allies?",
    trigger: 'random',
    options: [
      {
        text: 'Nobody will notice some bank transfers to Switzerland.',
        effects: { treasury: -1000000, growth: -1, approval: { revolutionaries: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'Send them away!',
        effects: { approval: { liberals: 5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'foreign_investment',
    title: 'A CHANCE FOR FOREIGN INVESTMENT!',
    summary: 'Comrade, an international firm have taken an interest in some of our natural resources. Perhaps we can provide some favourable terms for investment?',
    trigger: 'random',
    options: [
      {
        text: 'Our resources belong to the workers!',
        effects: { approval: { revolutionaries: 5, conservatives: -5, nationalists: 5, liberals: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'There is no harm in allowing this.',
        effects: { growth: 2, approval: { conservatives: 5, liberals: 5, revolutionaries: -10, nationalists: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'Try to sweeten the deal - demand an up-front payment for our schools.',
        effects: { treasury: 3000000, growth: 1, approval: { conservatives: 5, liberals: 5, revolutionaries: -5, nationalists: -5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'bourgeois_poet',
    title: 'A BOURGEOIS POET HAS HAD A SURPRISE HIT!',
    summary: 'Comrade, a degenerate book of "poetry" criticising the revolution has become an airport bestseller. Our Minister of Culture wants to know how to respond?',
    trigger: 'random',
    options: [
      {
        text: 'Free speech in the arts is absolute.',
        effects: { growth: 0.5, approval: { revolutionaries: -2, liberals: -2, conservatives: -2, nationalists: -2 } },
        hiddenEffects: { factionSize: { revolutionaries: -3 } }
      },
      {
        text: 'We must find a revolutionary poet!',
        effects: { treasury: -1000000 },
        hiddenEffects: { factionSize: { revolutionaries: 3 } }
      },
      {
        text: 'Ban this sick filth!',
        effects: { growth: -1, approval: { liberals: -10 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'field_jackets',
    title: 'OUR SOLDIERS NEED NEW FIELD JACKETS!',
    summary: "Comrade, our Minister of Defence has once again complained about our underfunded military. He says the troops' field jackets imported from America are in last season's style! Shall we produce our own?",
    trigger: 'random',
    options: [
      {
        text: 'Open a luxury garment factory.',
        effects: { treasury: -2000000, growth: 0.5, approval: { nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'A sweat shop will do.',
        effects: { treasury: -1000000, growth: 0.5, approval: { revolutionaries: -5, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: "What's wrong with old clothes?",
        effects: { approval: { nationalists: -5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'wall_street',
    title: 'WALL STREET HAS DONE IT AGAIN!',
    summary: 'Comrade, the American banks have once again been caught in a bubble! The global economy has hit a downturn and even we cannot escape. What shall we do?',
    trigger: 'random',
    options: [
      {
        text: 'Guarantee jobs for our workers!',
        effects: { treasury: -5000000, growth: -4, approval: { revolutionaries: 5, conservatives: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'We must live within our means...',
        effects: { growth: -8, approval: { revolutionaries: -10, conservatives: 5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'beachfront',
    title: 'WE HAVE SOME GREAT BEACHFRONT REAL ESTATE!',
    summary: "Comrade, the architect's plans are quite the attraction! A nice new hotel would attract tourists with deep pockets. Should we build this for the state, or attract some wealthy investors to pay up front?",
    trigger: 'random',
    options: [
      {
        text: 'The Revolutionary Hotel it is! Build it with public money.',
        effects: { treasury: -1000000, growth: 1, lastingGrowth: 0.2, approval: { revolutionaries: 3 } },
        hiddenEffects: {}
      },
      {
        text: 'It is important to attract foreign investment.',
        effects: { growth: 0.5, approval: { conservatives: 3 } },
        hiddenEffects: {}
      },
      {
        text: 'We have enough tourists as it is!',
        effects: { approval: { conservatives: -3, liberals: -3 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'tripadvisor',
    title: "WE RECEIVED THE WORLD'S WORST TRIPADVISOR REVIEW!",
    summary: 'Comrade, the reputation of our tourist industry is through the floor! What should we do to attract more visitors?',
    trigger: 'random',
    options: [
      {
        text: 'A lavish PR campaign will win people round.',
        effects: { treasury: -5000000, growth: -3 },
        hiddenEffects: {}
      },
      {
        text: 'We must invest more in our traditional culture to give visitors an unforgettable experience.',
        effects: { treasury: -2000000, growth: -5 },
        hiddenEffects: {}
      },
      {
        text: 'We should focus on other things.',
        effects: { growth: -8 },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'commodity_crisis',
    title: 'COMMODITY CRISIS!',
    summary: 'Comrade, the price of key goods has skyrocketed! This batch of inflation is making it harder for our industries to compete and they are passing price rises onto consumers. Who should we protect?',
    trigger: 'random',
    options: [
      {
        text: 'Our industry must remain viable - let them pass on price rises.',
        effects: { growth: -3, approval: { revolutionaries: -5, liberals: -3, nationalists: -3 } },
        hiddenEffects: {}
      },
      {
        text: 'Our people come first! Freeze prices and deal with the consequences.',
        effects: { treasury: -1000000, growth: -3, approval: { revolutionaries: 5, nationalists: 5, liberals: -3 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'war_borders',
    title: 'WAR NEAR OUR BORDERS!',
    summary: 'Comrade, our allies are under unprovoked attack! Well - they are under attack. Shall we go to their aid?',
    trigger: 'random',
    options: [
      {
        text: 'Send our troops now! Build munitions factories!',
        effects: { treasury: -10000000, growth: 2, approval: { revolutionaries: 10, nationalists: 10, liberals: -20, conservatives: -10 } },
        hiddenEffects: {}
      },
      {
        text: 'Send them aid and supplies... but they can fight their own war.',
        effects: { treasury: -5000000, approval: { revolutionaries: 2, nationalists: 2, liberals: -2, conservatives: -2 } },
        hiddenEffects: {}
      },
      {
        text: 'Give peace a chance, man.',
        effects: { approval: { revolutionaries: -5, nationalists: -5, liberals: 5, conservatives: 5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'miners_pensions',
    title: "THE MINERS WANT THEIR PENSIONS!",
    summary: "Comrade, the last government swindled our mineworkers out of their rightful pensions! But now they have turned up at our door looking for what is theirs... and the bill isn't cheap. Should we pay up?",
    trigger: 'random',
    options: [
      {
        text: 'Give them what is due!',
        effects: { treasury: -4000000, approval: { revolutionaries: 4 } },
        hiddenEffects: {}
      },
      {
        text: 'Take it up with the last guy.',
        effects: { approval: { revolutionaries: -4 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'drought',
    title: "IT HASN'T RAINED FOR MONTHS!",
    summary: 'Comrade, it turns out that "climate change" might be a bigger issue than we\'d thought. Our crops are perishing in the fields and we are running out of food in the markets! What should we do?',
    trigger: 'random',
    options: [
      {
        text: 'Import food from abroad and get cash to our farmers.',
        effects: { treasury: -8000000, growth: -5, approval: { revolutionaries: 5, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'It\'s time for an aid appeal. We cannot be too proud.',
        effects: { growth: -10, approval: { nationalists: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'These things will work themselves out...',
        effects: { growth: -15, approval: { revolutionaries: -20, liberals: -20, conservatives: -20, nationalists: -20 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'nationalise_cars',
    title: 'WE SHOULD TAKE THAT FOR OURSELVES!',
    summary: 'Comrade, our car manufacturers are owned by greedy foreign shareholders! Our Minister of Industry has suggested they would be better owned by the government.',
    trigger: 'random',
    options: [
      {
        text: 'Nationalise without compensation!',
        effects: { treasury: 5000000, growth: -2, approval: { revolutionaries: 10, liberals: -10, conservatives: -20, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'Buy them out...',
        effects: { treasury: -5000000, growth: 2, lastingGrowth: 0.3, approval: { revolutionaries: 5, liberals: 5, conservatives: -10, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: "Leave them be, or we'll scare off investors.",
        effects: { approval: { revolutionaries: -5, conservatives: 5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'highways',
    title: 'ROAD TO NOWHERE!',
    summary: 'Comrade, our Minister of Transport has brought forward plans for a massive network of new highways! The construction unions are delighted, but concerned schoolchildren are petitioning against destroying their "green spaces". Shall we go ahead?',
    trigger: 'random',
    options: [
      {
        text: 'Build baby build!',
        effects: { treasury: -5000000, growth: 1, lastingGrowth: 0.2, approval: { liberals: -10 } },
        hiddenEffects: {}
      },
      {
        text: 'Save the trees.',
        effects: { approval: { liberals: 10 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'railways',
    title: 'MIDNIGHT TRAIN GOING ANYWHERE!',
    summary: 'Comrade, our Minister of Transport has agreed a deal to build a new network of high speed railways! He forgot to check with you first... Shall we go ahead?',
    trigger: 'random',
    options: [
      {
        text: 'Make them go as fast as possible!',
        effects: { treasury: -5000000, growth: 2, lastingGrowth: 0.3, approval: { conservatives: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'I like the old slow trains.',
        effects: { approval: { conservatives: 5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'smog',
    title: 'THE SMOG IS GETTING TOO MUCH!',
    summary: 'Comrade, our efforts to stimulate industry have led *cough* to dirty air, filthy rivers, and contaminated soils! Should we push on... or clean up?',
    trigger: 'random',
    options: [
      {
        text: 'Clean up our act and fine those responsible!',
        effects: { treasury: 2000000, growth: -1, approval: { liberals: 10 } },
        hiddenEffects: {}
      },
      {
        text: "What's a little lung disease between friends?",
        effects: { treasury: -2000000, growth: 1, approval: { liberals: -10 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'tree_children',
    title: 'A TREE FOR EVERY CHILD!',
    summary: 'Comrade, our Minister of Education turned up drunk to a teachers union conference and promised to plant a tree for every child. This has not been budgeted for! What should we do?',
    trigger: 'random',
    options: [
      {
        text: 'Children are the future, and so are trees.',
        effects: { treasury: -1000000, approval: { revolutionaries: 5, liberals: 5, conservatives: 5, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'He can pay for it himself!',
        effects: { approval: { revolutionaries: -5, liberals: -5, conservatives: -5, nationalists: -5 } },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'second_may_day',
    title: 'A SECOND MAY DAY!',
    summary: 'Comrade, our workers are tired... and not very happy! Perhaps a day off would help?',
    trigger: 'random',
    options: [
      {
        text: 'An annual Revolution Day will ease their spirits!',
        effects: { treasury: -1000000, approval: { revolutionaries: 5 } },
        hiddenEffects: { factionSize: { revolutionaries: 3 } }
      },
      {
        text: 'Celebrate our armed forces with an annual Veterans Day!',
        effects: { treasury: -1000000, approval: { nationalists: 5 } },
        hiddenEffects: { factionSize: { nationalists: 3 } }
      },
      {
        text: 'Send them back to work!',
        effects: {},
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'tabloid_lies',
    title: 'ANOTHER DAY, ANOTHER TABLOID LIE!',
    summary: 'Comrade, the filthy newspapers are printing more lies about you and your "personal life"! Surely now is the time to finally act?',
    trigger: 'random',
    options: [
      {
        text: 'Close them all down!',
        effects: { growth: -1, approval: { liberals: -20 } },
        hiddenEffects: {}
      },
      {
        text: 'Replace their editors with those more... loyal.',
        effects: { growth: -1, approval: { liberals: -10 } },
        hiddenEffects: { factionSize: { revolutionaries: 5 } }
      },
      {
        text: 'A free press is vital for our international reputation!',
        effects: {},
        hiddenEffects: { factionSize: { revolutionaries: -5 } }
      }
    ]
  },
  {
    id: 'gangsters',
    title: 'I KNEW IT WAS HIM ALL ALONG...',
    summary: "Comrade, the gangsters are out of control! Protection money, smuggling, weapons... they won't let us do any of it! Is it time for a crack down?",
    trigger: 'random',
    options: [
      {
        text: 'Send in the army to clear them out!',
        effects: { growth: 1, approval: { nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'Perhaps we can turn them into friends...',
        effects: { treasury: 3000000, growth: -2 },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'nature_reserves',
    title: 'LAND FOR THE WORKERS!',
    summary: 'Comrade, our people are stuck in grimy towns without fresh air and the wonder of the outdoors. A network of nature reserves would instill national pride! Shall we go ahead?',
    trigger: 'random',
    options: [
      {
        text: 'Let a thousand flowers bloom!',
        effects: { treasury: -3000000, approval: { revolutionaries: 5, liberals: 5, conservatives: 5, nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: 'That land would make a better factory.',
        effects: { growth: 1 },
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'music_festival',
    title: "WORKER'S WOODSTOCK!",
    summary: 'Comrade, the people are bored! We could entertain our workers - and more than a few tourists - with a grand music festival. Is it worth the cost?',
    trigger: 'random',
    options: [
      {
        text: 'Can we book Dylan?',
        effects: { treasury: -5000000, growth: 2 },
        hiddenEffects: {}
      },
      {
        text: "It'd be too loud, man.",
        effects: {},
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'wrestling',
    title: 'KEEP IT KAYFABE!',
    summary: 'Comrade, we have been approached by a large wrestling promotion who want to hold a major event! Our Minister of Culture thinks it is capitalist nonsense... does he have a point?',
    trigger: 'random',
    options: [
      {
        text: 'Dig out my spandex.',
        effects: { treasury: -2000000, growth: 1 },
        hiddenEffects: {}
      },
      {
        text: "It's not even a real sport!",
        effects: {},
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'world_cup',
    title: 'A CHANCE TO SHINE ON THE WORLD STAGE!',
    summary: 'Comrade, we have a chance to qualify for the World Cup! Our team is... okay. Maybe our chances would be better if we offered the referee a nice... retirement package?',
    trigger: 'random',
    options: [
      {
        text: 'Give him whatever he wants. And ask about the FIFA Peace Prize.',
        effects: { treasury: -1000000, growth: 2, approval: { nationalists: 5 } },
        hiddenEffects: {}
      },
      {
        text: "We will qualify honestly, or we won't qualify at all.",
        effects: {},
        hiddenEffects: {}
      }
    ]
  },
  {
    id: 'oil_spill',
    title: 'THE BLACK, BLACK OIL!',
    summary: 'Comrade, an oil tanker has crashed and our beaches are covered in black mess! We are being blamed for our... relaxed environmental protections. Who should we blame instead?',
    trigger: 'random',
    options: [
      {
        text: 'Find the environmental officials responsible and jail them! Jail somebody...',
        effects: { growth: -3, approval: { liberals: -5 } },
        hiddenEffects: {}
      },
      {
        text: 'Blame the oil company - seize some of their assets to pay for it!',
        effects: { treasury: 5000000, growth: -6, approval: { revolutionaries: 5 } },
        hiddenEffects: {}
      }
    ]
  }
];

// Shown whenever the treasury runs dry, so it can happen more than once.
const BANKRUPTCY_EVENT = {
  id: 'bankruptcy',
  repeatable: true,
  title: 'WE HAVE RUN OUT OF CASH!',
  summary: 'Comrade, our treasury has run dry... What should we do?',
  options: [
    {
      text: 'Seize some assets from the rich!',
      effects: { treasury: 10000000, growth: -10, approval: { liberals: -10, conservatives: -20, nationalists: -10 } },
      hiddenEffects: {}
    },
    {
      text: 'Ask the IMF for a loan!',
      effects: { treasury: 10000000, imfLoan: true, growth: -5, approval: { revolutionaries: -20, liberals: -10, conservatives: -10, nationalists: -10 } },
      hiddenEffects: {}
    },
    {
      text: 'Run out of money? Just print some more!',
      effects: { treasury: 10000000, growth: -10, approval: { revolutionaries: -10, liberals: -10, conservatives: -10, nationalists: -10 } },
      hiddenEffects: {}
    }
  ]
};
