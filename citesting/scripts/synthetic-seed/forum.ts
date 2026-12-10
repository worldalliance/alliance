// Forum posts, each with a thread of comments. `author` and `by` are indexes
// into members (members.ts); a reply names the index of the comment it answers.

export type SeedComment = { by: number; text: string; replyTo?: number };

export type SeedPost = {
  id: number;
  author: number;
  title: string;
  body: string;
  pinned?: boolean;
  day: number;
  comments: SeedComment[];
};

export const posts: SeedPost[] = [
  {
    id: 100,
    author: 0,
    title: "Welcome, and how the forum works",
    body: "Welcome to the forum! This is the place to share what you've done, ask questions about an action, and swap ideas for future projects.\n\nPlease be kind: everyone here gives up some of their week to help.",
    pinned: true,
    day: -40,
    comments: [
      { by: 8, text: "Thanks for setting this up! Excited to get started." },
      { by: 12, text: "Is there a way to see past actions?" },
      {
        by: 0,
        replyTo: 1,
        text: "Yes, they're on your profile and on each action's page.",
      },
      { by: 20, text: "Hello from the lake, where it is very cold." },
    ],
  },
  {
    id: 101,
    author: 9,
    title: "Street sweep: share your strangest find",
    body: "I found a single roller skate and a garden gnome. What did everyone else find?",
    day: -33,
    comments: [
      { by: 14, text: "A full set of bowling pins. Truly baffling." },
      { by: 22, text: "Three umbrellas, all inside out." },
      {
        by: 9,
        replyTo: 0,
        text: "Bowling pins! There must be a story there.",
      },
      { by: 31, text: "Mostly bottle caps, but a lot of them." },
      { by: 3, replyTo: 3, text: "Bottle caps add up fast. Nice work." },
    ],
  },
  {
    id: 102,
    author: 16,
    title: "Book recommendations thread",
    body: "Post the book you recommended for the library action here too, so we can all see the list in one place.",
    day: -26,
    comments: [
      {
        by: 25,
        text: "A field guide to the birds of my region. It changed my morning walks.",
      },
      { by: 40, text: "Anything about the history of bicycles." },
      { by: 18, replyTo: 0, text: "Seconded. Bird guides are underrated." },
    ],
  },
  {
    id: 103,
    author: 1,
    title: "Fridge results: colder isn't better",
    body: "A lot of you found your fridge set colder than it needs to be. Around 4°C (39°F) keeps food safe without wasting energy.",
    day: -18,
    comments: [
      {
        by: 11,
        text: "Mine was at 1°C. Fixed it, and the lettuce is happier.",
      },
      {
        by: 27,
        text: "The paper test showed my seal is worn. Ordering a new one.",
      },
      { by: 4, replyTo: 1, text: "Good catch. A worn seal is an easy fix." },
    ],
  },
  {
    id: 104,
    author: 5,
    title: "Ideas for next month's project",
    body: "The vote is open on next month's project. If you have an idea that isn't on the list, share it here.",
    day: -2,
    comments: [
      { by: 30, text: "A seed swap would be fun in the spring." },
      { by: 44, text: "Repair café, please! I have three toasters to fix." },
      { by: 7, replyTo: 1, text: "Only three? Bring them all." },
      { by: 36, text: "Could we do a coat drive before winter ends?" },
    ],
  },
];
