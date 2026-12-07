import { useSignupFaces } from "@alliance/shared/lib/useSignupFaces";
import { cn } from "@alliance/shared/styles/util";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import type { StyleWithVars } from "@alliance/sharedweb/ui/cssVars";
import { useState } from "react";
import { FitStage } from "../../components/FitStage";
import { MEMBER_FACES } from "../memberFaces";
import {
  ActionExampleCard,
  TimelineEntryKind,
  type ActionExample,
} from "./ActionExampleCard";

/** The action carrying an update leads, since it is the one that shows a result. */
const ACTIONS: ActionExample[] = [
  {
    id: "police-ai-records",
    title:
      "Submit a public records request on AI spending by California police",
    description:
      "Members ask California police departments to disclose their AI and surveillance contracts, to build a statewide map of police technology use.",
    timeline: [
      {
        kind: TimelineEntryKind.Update,
        title: "Records show a 47% increase in police AI spending",
        time: "2 days ago",
        body: "We mapped the purchases from 102 departments, so anyone can see what police in their city are buying.",
      },
      {
        kind: TimelineEntryKind.Update,
        title: "Members got records from 102 police departments",
        time: "6 days ago",
      },
      {
        kind: TimelineEntryKind.Event,
        title: "Members taking action",
        time: "23 days ago",
      },
    ],
    barAtIndex: 2,
    completed: 87,
    expected: 100,
    minutes: 15,
    body: [
      {
        text: "You’ll send a public records request asking a California police department to disclose its contracts for AI and surveillance technology.",
      },
      {
        heading: "Background",
        text: "Police departments increasingly use predictive policing algorithms, mass-surveillance networks and AI that drafts police reports. Their deals with tech vendors aren’t disclosed to the public by default.",
      },
    ],
  },
  {
    id: "food-drive",
    title: "Make a plan to collect and donate food",
    description:
      "Over two weeks, members run food drives in their communities and bring what they collect to a local food bank.",
    timeline: [
      {
        kind: TimelineEntryKind.Update,
        title: "Members donated more than 400 items and $1,300 to food banks",
        time: "4 days ago",
        body: "The most-donated items were beans, pasta and rice, alongside 9 full bags of groceries and 6 buckets of homegrown lemons and limes.",
      },
      {
        kind: TimelineEntryKind.Event,
        title: "Members taking action",
        time: "25 days ago",
      },
    ],
    barAtIndex: 1,
    completed: 112,
    expected: 155,
    minutes: 15,
    body: [
      {
        text: "This week you’ll plan a food drive, and next week you’ll bring what you collect to the donation location you chose.",
      },
      {
        heading: "Background",
        text: "About one in ten people worldwide face severe food insecurity. Community food banks can offer relief from hunger.",
      },
    ],
  },
  {
    id: "trash-data",
    title: "Collect trash data for a citizen science project",
    description:
      "Members log what they find on one short walk, so researchers get a picture of local waste no single survey could reach.",
    timeline: [
      {
        kind: TimelineEntryKind.Update,
        title: "Members collected data on 1,022 pieces of trash",
        time: "5 days ago",
        body: "We picked up and recorded a total of 1,022 pieces of trash. The most-documented item was a beverage bottle.",
      },
      {
        kind: TimelineEntryKind.Event,
        title: "Members taking action",
        time: "27 days ago",
      },
    ],
    barAtIndex: 1,
    completed: 152,
    expected: 163,
    minutes: 15,
    body: [
      {
        text: "Take one short walk you would have taken anyway and log every piece of litter you pass in the TrashBlitz app.",
      },
      {
        heading: "Background",
        text: "Litter surveys are expensive to run at scale, so most of the world has never been surveyed once. Volunteer transects are what fill the gaps.",
      },
    ],
  },
];

/** Centred on the desktop row, where a middle card reads as the example. */
const ROW_ORDER = [1, 0, 2];

const FACES_PER_CARD = 4;

/**
 * A different set of members on each mockup, off the live roll. Falls back to
 * the bundled avatars until the request lands, and wraps where the database
 * holds fewer photos than the three cards want.
 */
function useCardFaces() {
  const members = useSignupFaces(null, {
    count: FACES_PER_CARD * ACTIONS.length,
  });
  const photos = members
    .map((member) => member.profilePicture)
    .filter((url): url is string => Boolean(url));
  const pool = photos.length > 0 ? photos : MEMBER_FACES;

  return (card: number) =>
    Array.from(
      { length: FACES_PER_CARD },
      (_, i) => pool[(card * FACES_PER_CARD + i) % pool.length],
    );
}

const CARD_WIDTH = 380;
const CARD_HEIGHT = 460;

const ROW_HEIGHT = "46vh";

const ROW_GAP_REM = 1.5;

/** Each card is as wide as the row is tall, at the card's own aspect ratio. */
const ROW_MAX_WIDTH = `calc(${
  (ROW_ORDER.length * CARD_WIDTH) / CARD_HEIGHT
} * ${ROW_HEIGHT} + ${(ROW_ORDER.length - 1) * ROW_GAP_REM}rem)`;

/** The cap is a variable so a phone held sideways can lift it and crop instead. */
const ROW_STYLE: StyleWithVars = {
  height: ROW_HEIGHT,
  "--mocks-row-max": ROW_MAX_WIDTH,
};

/** Kept in step with the rule in `onboarding.css` that lifts the cap. */
const CROP_QUERY = "(orientation: landscape) and (max-height: 560px)";

/** How far back each card behind the front one sits, in the deck's own pixels. */
const DECK_STEP_Y = 18;
const DECK_SCALE_STEP = 0.05;

const DECK_WIDTH = CARD_WIDTH;
const DECK_HEIGHT = CARD_HEIGHT + DECK_STEP_Y * (ACTIONS.length - 1);

/**
 * The three actions as a deck: tapping the front card sends it to the back and
 * brings the next one up, so a phone can reach all three without scrolling.
 */
function Deck({
  className,
  facesFor,
}: {
  className?: string;
  facesFor: (card: number) => string[];
}) {
  const [order, setOrder] = useState(ACTIONS.map((_, i) => i));

  const cycle = () => setOrder(([first, ...rest]) => [...rest, first]);

  return (
    <FitStage
      width={DECK_WIDTH}
      height={DECK_HEIGHT}
      className={cn("min-h-0 w-full flex-1", className)}
    >
      <button
        type="button"
        onClick={cycle}
        aria-label="Show the next action"
        className="absolute inset-0 cursor-pointer text-left focus:outline-none"
      >
        {ACTIONS.map((action, index) => {
          const depth = order.indexOf(index);

          return (
            <span
              key={action.id}
              className="absolute inset-x-0 top-0 block rounded-lg shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-out"
              style={{
                height: CARD_HEIGHT,
                zIndex: ACTIONS.length - depth,
                transform: `translateY(${depth * DECK_STEP_Y}px) scale(${1 - depth * DECK_SCALE_STEP})`,
              }}
            >
              <ActionExampleCard action={action} faces={facesFor(index)} />
            </span>
          );
        })}
      </button>
    </FitStage>
  );
}

export function CommitmentMocks() {
  const facesFor = useCardFaces();
  const crop = useMediaQuery(CROP_QUERY);

  return (
    <div className="ob-mocks flex min-h-0 flex-1 flex-col justify-center lg:flex-none">
      {/* Capped at what the cards actually occupy once scaled to the row's
          height. Left to grow, each stage takes an equal slice of an ultrawide
          panel and the cards scatter to its edges. */}
      <div
        className="ob-mocks__row mx-auto hidden w-full min-h-0 gap-6 lg:flex"
        style={ROW_STYLE}
      >
        {ROW_ORDER.map((index) => (
          <FitStage
            key={ACTIONS[index].id}
            width={CARD_WIDTH}
            height={CARD_HEIGHT}
            crop={crop}
            className="ob-mock-stage min-h-0 w-full flex-1"
          >
            <ActionExampleCard
              action={ACTIONS[index]}
              faces={facesFor(index)}
            />
          </FitStage>
        ))}
      </div>

      <Deck className="ob-mocks__deck lg:hidden" facesFor={facesFor} />
    </div>
  );
}
