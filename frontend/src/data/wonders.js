// Naked-eye wonders: the few things beyond single stars that you can see with
// just your eyes — clusters, clouds of gas and dust, and other galaxies.
//
//   ra, dec    middle of the object (J2000, degrees)
//   host       the constellation it sits in (IAU code, as in sky.json)
//   axes, pa   rough size on the sky in degrees (long, short) and the way the
//              long side points (degrees from north through east)
//   mag        how bright it looks overall (null for the dark cloud)
//   cityOk     can it be seen through city light? Most need a dark sky.
//   fig        which little picture to draw: galaxy, cluster, nebula or dark
//
// The words follow the same plain, classical tone as the constellation stories.

export const WONDERS = [
  {
    id: 'pleiades', name: 'The Pleiades', kind: 'Star cluster', fig: 'cluster',
    names: ['pleiades', 'seven sisters', 'm45'],
    ra: 56.75, dec: 24.12, host: 'Tau', axes: [2, 2], pa: 0, mag: 1.6, cityOk: true,
    distance: '444 light-years',
    what: 'A family of young blue-white stars, born together about 100 million years ago and still travelling through space side by side.',
    look: 'A tiny, misty dipper of six or seven stars — easy to see even from a town.',
    find: "Follow the three stars of Orion's Belt past the orange star Aldebaran, then keep going about the same distance again to a tight little knot of stars.",
    fact: 'Most people count six or seven stars, but binoculars show dozens, and the whole cluster holds more than a thousand.',
    legend: 'The ancient Greeks called them the Seven Sisters, daughters of the giant Atlas. Zeus placed them in the sky, where Orion the hunter chases them for ever but never catches up.',
  },
  {
    id: 'orion-nebula', name: 'The Orion Nebula', kind: 'Nebula', fig: 'nebula',
    names: ['orion nebula', 'great orion nebula', 'm42'],
    ra: 83.82, dec: -5.39, host: 'Ori', axes: [1.1, 1], pa: 0, mag: 4, cityOk: false,
    distance: '1,300 light-years',
    what: 'A giant glowing cloud of gas where brand-new stars are being born right now.',
    look: "The middle 'star' of Orion's sword looks a little fuzzy — that fuzz is the nebula.",
    find: "Find the three stars of Orion's Belt. A short line of fainter stars hangs off the Belt: that's Orion's sword. The middle one is the nebula.",
    fact: 'Binoculars show a misty glow shaped a bit like a bird, lit up by four baby stars in its heart called the Trapezium.',
    legend: 'Nobody noticed it was a cloud until 1610, soon after the first telescopes were pointed at the sky.',
  },
  {
    id: 'andromeda-galaxy', name: 'The Andromeda Galaxy', kind: 'Galaxy', fig: 'galaxy',
    names: ['andromeda galaxy', 'andromeda nebula', 'm31'],
    ra: 10.68, dec: 41.27, host: 'And', axes: [3.2, 1], pa: 35, mag: 3.4, cityOk: false,
    distance: '2.5 million light-years',
    what: 'A whole other galaxy like our Milky Way, a giant spiral of about a trillion stars.',
    look: 'A faint, long smudge of light, like breath on a window. Look slightly to one side of it and it seems to get brighter.',
    find: "Start at the corner of the great Square of Pegasus and follow Andromeda's chain of stars two steps to Mirach. Turn toward Cassiopeia's W and step across two fainter stars: the smudge is just past the second one.",
    fact: "It's the farthest thing you can see with just your eyes. The light reaching you tonight left it 2.5 million years ago, long before there were any people like us on Earth.",
    legend: "The Persian astronomer al-Sufi wrote about this 'little cloud' more than a thousand years ago, in the year 964.",
  },
  {
    id: 'lmc', name: 'The Large Magellanic Cloud', kind: 'Galaxy', fig: 'galaxy',
    names: ['large magellanic cloud', 'magellanic clouds', 'magellanic cloud', 'lmc'],
    ra: 80.89, dec: -69.76, host: 'Dor', axes: [10, 8], pa: 170, mag: 0.9, cityOk: false,
    distance: '160,000 light-years',
    what: 'A small galaxy right next door, circling our Milky Way a little like a moon circles a planet.',
    look: 'A pale, misty patch about the size of your fist held at arm\'s length, like a torn-off piece of the Milky Way.',
    find: 'On a dark, moonless night look deep into the southern sky, roughly halfway between the bright star Canopus and the south pole of the sky. Its little sister is about one outstretched hand-span away.',
    fact: 'It holds around 30 billion stars, and the Tarantula Nebula inside it is the busiest star nursery in our whole neighbourhood of galaxies.',
    legend: "Sailors on Ferdinand Magellan's voyage around the world wrote about the two clouds 500 years ago, and they have carried his name ever since.",
  },
  {
    id: 'smc', name: 'The Small Magellanic Cloud', kind: 'Galaxy', fig: 'galaxy',
    names: ['small magellanic cloud', 'smc'],
    ra: 13.19, dec: -72.83, host: 'Tuc', axes: [5.3, 3.1], pa: 45, mag: 2.7, cityOk: false,
    distance: '200,000 light-years',
    what: "The Large Magellanic Cloud's little sister: another small galaxy circling our own.",
    look: 'A smaller, fainter misty patch, like a lost cloud that stays put all night.',
    find: 'Find the Large Magellanic Cloud, then look about one outstretched hand-span away, on the side toward the bright star Achernar.',
    fact: "Just beside it is 47 Tucanae, which looks like a fuzzy star but is really a ball of about a million stars.",
    legend: 'Sailors used the two Clouds to help find south. From much of the southern hemisphere they never set, circling the pole all night long.',
  },
  {
    id: 'jewel-box', name: 'The Jewel Box', kind: 'Star cluster', fig: 'cluster',
    names: ['jewel box', 'kappa crucis'],
    ra: 193.4, dec: -60.37, host: 'Cru', axes: [0.2, 0.2], pa: 0, mag: 4.2, cityOk: false,
    distance: '6,400 light-years',
    what: 'A small, sparkling cluster of about a hundred young stars.',
    look: 'To your eyes it looks like a single fuzzy star. Binoculars turn it into a tiny letter A made of coloured gems.',
    find: "It sits just beside Mimosa, the bright blue-white star at one end of the Southern Cross's cross-bar — the end nearest the Coalsack.",
    fact: 'One of its stars is a red supergiant, glowing like a ruby among blue-white diamonds.',
    legend: "The astronomer John Herschel named it in the 1830s, saying it looked like 'a casket of variously coloured precious stones'.",
  },
  {
    id: 'coalsack', name: 'The Coalsack', kind: 'Dark nebula', fig: 'dark',
    names: ['coalsack', 'coal sack', 'coalsack nebula'],
    ra: 192.5, dec: -62.5, host: 'Cru', axes: [7, 5], pa: 120, mag: null, cityOk: false,
    distance: '600 light-years',
    what: 'A huge cloud of dark dust that blocks the light of the stars behind it.',
    look: 'A dark, starless hole in the bright band of the Milky Way. You need a really dark sky to see the Milky Way around it.',
    find: 'Find the Southern Cross. Snug against its side, next to Mimosa and Acrux, is an inky patch where the Milky Way seems to have a hole in it.',
    fact: "It isn't empty at all: it's a cloud thick enough to hide the stars behind it, and one day new stars may be born inside it.",
    legend: "European sailors called it the 'Coal Sack' when they first sailed far enough south to see it, about 500 years ago.",
  },
]
