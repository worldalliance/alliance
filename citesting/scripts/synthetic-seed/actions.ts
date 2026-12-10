// Synthetic actions for the seed, dated in days from the seed's reference date
// (SEED_REFERENCE_DATE in citesting/src/seed-database.ts), which the loader
// shifts to the day it loads.

export enum Phase {
  /** Ran and finished: planned, members took action, office acted, completed. */
  Done = "done",
  Open = "open",
  /** Planned; members take action after the reference date. */
  Upcoming = "upcoming",
}

export type Field =
  | { kind: "text"; text: string }
  | { kind: "header"; text: string }
  | { kind: "checkbox"; label: string }
  | { kind: "radio"; label: string; options: string[] }
  | { kind: "textarea"; label: string }
  | { kind: "number"; label: string };

export type SeedAction = {
  id: number;
  suiteId: number;
  name: string;
  shortDescription: string;
  body: string;
  timeEstimate: number;
  phase: Phase;
  /** Day members start taking action, relative to the reference date. */
  startDay: number;
  fields: Field[];
  update?: { title: string; summary: string; paragraphs: string[] };
};

export const suites = [
  { id: 100, name: "Week 1: Street sweep" },
  { id: 101, name: "Week 2: Library cards" },
  { id: 102, name: "Week 3: Kitchen energy check" },
  { id: 103, name: "Week 4: Rain barrel rebates" },
  { id: 104, name: "Week 5: Thank-you notes and next month's project" },
  { id: 105, name: "Week 6: Pollinator patches" },
];

const yesNo = ["Yes", "No"];

export const actions: SeedAction[] = [
  {
    id: 100,
    suiteId: 100,
    name: "Spend 20 minutes picking up litter on your street",
    shortDescription:
      "A short sweep by many members adds up to a visibly cleaner neighborhood.",
    body: "Grab a bag and a pair of gloves and spend 20 minutes collecting litter on your street or a nearby park path.\n\nCount the bags you fill so we can add up the total across members.",
    timeEstimate: 25,
    phase: Phase.Done,
    startDay: -35,
    fields: [
      {
        kind: "text",
        text: "Wear gloves, and leave anything sharp or hazardous for your local council to collect.",
      },
      { kind: "checkbox", label: "I spent 20 minutes picking up litter" },
      { kind: "number", label: "How many bags did you fill?" },
      { kind: "textarea", label: "What was the strangest thing you found?" },
    ],
    update: {
      title: "Members filled 64 bags of litter",
      summary: "Members filled 64 bags of litter in one week.",
      paragraphs: [
        "Across 29 streets and parks, members collected 64 bags of litter in a single week.",
        "The strangest find was a full set of bowling pins, now living a second life in a community garden.",
      ],
    },
  },
  {
    id: 101,
    suiteId: 101,
    name: "Get a library card and borrow one book",
    shortDescription:
      "Library usage numbers help keep branch hours and budgets in place.",
    body: "Visit your local library, sign up for a card if you don't have one, and borrow any book.\n\nBranches report usage to their councils, so every new card is a small vote for keeping them open.",
    timeEstimate: 30,
    phase: Phase.Done,
    startDay: -28,
    fields: [
      {
        kind: "radio",
        label: "Did you already have a library card?",
        options: yesNo,
      },
      { kind: "checkbox", label: "I borrowed a book" },
      { kind: "textarea", label: "Which book did you borrow?" },
    ],
    update: {
      title: "Members signed up for 18 new library cards",
      summary: "18 members got their first library card this week.",
      paragraphs: [
        "18 members signed up for their first library card, and members borrowed 41 books in total.",
      ],
    },
  },
  {
    id: 102,
    suiteId: 101,
    name: "Recommend a book to other members",
    shortDescription: "A shared reading list for members who want one.",
    body: "Tell other members about a book you'd recommend, and why. We'll collect the answers into a reading list.",
    timeEstimate: 10,
    phase: Phase.Done,
    startDay: -28,
    fields: [
      { kind: "textarea", label: "Which book do you recommend?" },
      { kind: "textarea", label: "Why should another member read it?" },
    ],
  },
  {
    id: 103,
    suiteId: 102,
    name: "Check your fridge temperature and door seals",
    shortDescription:
      "A fridge set a few degrees too cold wastes energy every hour of the day.",
    body: "Put a thermometer in your fridge for an hour, then check the door seals by closing the door on a sheet of paper. If the paper slides out easily, the seal may need replacing.",
    timeEstimate: 15,
    phase: Phase.Done,
    startDay: -21,
    fields: [
      { kind: "header", text: "Step 1" },
      { kind: "number", label: "What temperature did your fridge read?" },
      { kind: "header", text: "Step 2" },
      {
        kind: "radio",
        label: "Did the paper slide out easily?",
        options: yesNo,
      },
      { kind: "checkbox", label: "I adjusted my fridge's setting if needed" },
    ],
    update: {
      title: "One in three fridges was set colder than needed",
      summary: "One in three members' fridges was set colder than needed.",
      paragraphs: [
        "One in three members found their fridge set colder than the recommended range, and most adjusted it on the spot.",
        "Seven members found a worn door seal.",
      ],
    },
  },
  {
    id: 104,
    suiteId: 103,
    name: "Find out whether your area offers rain barrel rebates",
    shortDescription:
      "Many water utilities pay part of the cost of a rain barrel, but few people know.",
    body: "Search your water utility's website, or call them, to find out whether they offer a rebate on rain barrels. Note the amount and any conditions.",
    timeEstimate: 20,
    phase: Phase.Done,
    startDay: -14,
    fields: [
      {
        kind: "radio",
        label: "Does your area offer a rebate?",
        options: yesNo,
      },
      { kind: "number", label: "If so, how much is it, in dollars?" },
      { kind: "textarea", label: "Any conditions worth knowing?" },
    ],
    update: {
      title: "Most members' utilities offer a rain barrel rebate",
      summary: "Members found rebates averaging $45.",
      paragraphs: [
        "Members in 22 areas found a rebate, averaging $45 per barrel.",
      ],
    },
  },
  {
    id: 105,
    suiteId: 104,
    name: "Write a thank-you note to a public worker",
    shortDescription:
      "Librarians, bus drivers and park crews rarely hear that their work is noticed.",
    body: "Write a short note thanking a public worker in your area: a librarian, a bus driver, a park crew, or anyone else whose work you rely on. Hand it over or post it.",
    timeEstimate: 15,
    phase: Phase.Open,
    startDay: -3,
    fields: [
      { kind: "textarea", label: "Who did you thank?" },
      { kind: "checkbox", label: "I delivered my note" },
    ],
  },
  {
    id: 106,
    suiteId: 104,
    name: "Vote on next month's group project",
    shortDescription: "Members choose what we work on together next month.",
    body: "Pick the project you'd most like members to take on next month. The option with the most votes wins.",
    timeEstimate: 5,
    phase: Phase.Open,
    startDay: -3,
    fields: [
      {
        kind: "radio",
        label: "Which project should we take on?",
        options: [
          "Plant pollinator patches",
          "Repair café weekend",
          "Coat drive",
        ],
      },
      { kind: "textarea", label: "Anything you'd add?" },
    ],
  },
  {
    id: 107,
    suiteId: 104,
    name: "Discuss what makes a good group project",
    shortDescription:
      "Share what you've liked, and not liked, about past projects.",
    body: "Tell other members which past project you enjoyed most, and what you'd change about how we run them.",
    timeEstimate: 10,
    phase: Phase.Open,
    startDay: -3,
    fields: [
      { kind: "textarea", label: "Which past project did you enjoy most?" },
      { kind: "textarea", label: "What would you change?" },
    ],
  },
  {
    id: 108,
    suiteId: 105,
    name: "Plan a small pollinator patch",
    shortDescription:
      "A square meter of native flowers feeds bees and butterflies all summer.",
    body: "Pick a sunny spot, even a window box, and choose three native plants that flower at different times of year.",
    timeEstimate: 20,
    phase: Phase.Upcoming,
    startDay: 4,
    fields: [
      { kind: "textarea", label: "Where will your patch go?" },
      { kind: "textarea", label: "Which three plants did you choose?" },
    ],
  },
];
