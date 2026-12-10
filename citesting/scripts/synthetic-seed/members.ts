export enum Role {
  Admin = "Admin",
  Leader = "Leader",
  Member = "Member",
}

export type SeedMember = {
  id: number;
  role: Role;
  name: string;
  email: string;
  bio: string;
};

export const FIRST_MEMBER_ID = 100;

// Invented names, none of them an existing film character's.
const people: { role: Role; name: string }[] = [
  ...["Ana Ortiz", "Barnaby Quill", "Wren Fiddlesworth"].map((name) => ({
    role: Role.Admin,
    name,
  })),
  ...[
    "Pip Marigold",
    "Otto Bramblecrest",
    "Juniper Vale",
    "Rufus Tinkerton",
    "Mabel Sprocket",
  ].map((name) => ({ role: Role.Leader, name })),
  ...[
    "Gilbert Pebbleton",
    "Lulu Fernwhistle",
    "Ziggy Cobblestone",
    "Hazel Nutley",
    "Milo Featherby",
    "Poppy Larkspur",
    "Fennel Brightwater",
    "Tansy Tumbleweed",
    "Rocco Puddlefoot",
    "Esme Starling",
    "Archie Bumblebrook",
    "Clementine Ruff",
    "Teddy Merriweather",
    "Nell Copperpot",
    "Bodhi Windlass",
    "Ivy Thimble",
    "Oscar Grumbleton",
    "Daisy Lanternhill",
    "Ferris Wheelwright",
    "Margo Dumpling",
    "Percy Wobblestone",
    "Lottie Saltmarsh",
    "Basil Crumbsworth",
    "Olive Pennywhistle",
    "Hector Mudlark",
    "Rosalind Kettle",
    "Jasper Fizzwick",
    "Maisie Haystack",
    "Cosmo Driftwood",
    "Dot Applegate",
    "Felix Grimsby",
    "Greta Honeycomb",
    "Monty Buttonwood",
    "Prue Weatherby",
    "Stanley Rumbleforth",
    "Trixie Lamplighter",
    "Augie Pickering",
    "Beatrix Quillfeather",
    "Cyrus Mossbottom",
    "Delphine Spark",
    "Edgar Plumtree",
    "Frankie Cloudberry",
    "Gwendolyn Bramble",
  ].map((name) => ({ role: Role.Member, name })),
];

const pastimes = [
  "Fixes old bicycles in the garage",
  "Keeps a very opinionated sourdough starter",
  "Counts birds on the morning walk",
  "Builds birdhouses out of scrap wood",
  "Plays the tuba in a community band",
  "Grows far too many tomatoes",
  "Knits scarves for the whole street",
  "Runs a tiny free library on the corner",
  "Paints murals on fences, with permission",
  "Collects maps of places not yet visited",
  "Bakes bread for the neighbors on Sundays",
  "Repairs toasters nobody else will touch",
  "Swims in the lake every month of the year",
  "Teaches chess at the community center",
];

const reasons = [
  "Joined to help small efforts add up.",
  "Here because neighbors can do more together.",
  "Wants to leave the town tidier than it was found.",
  "Believes a little time each week goes a long way.",
  "Curious how far a group of strangers can get.",
  "Likes a plan with a clear finish line.",
  "Here to learn by doing.",
];

export const members: SeedMember[] = people.map(({ role, name }, index) => {
  const id = FIRST_MEMBER_ID + index;
  return {
    id,
    role,
    name: `${name} (${role})`,
    email: `member${id}@example.com`,
    bio: `${pastimes[index % pastimes.length]}. ${reasons[index % reasons.length]}`,
  };
});

export const byRole = (role: Role) => members.filter((m) => m.role === role);
