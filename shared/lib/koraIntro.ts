export enum KoraIntroMedia {
  Video = "video",
  Overview = "overview",
  None = "none",
}

export type KoraIntroPage = {
  title: string;
  /** Markdown above the media. */
  before: string;
  media: KoraIntroMedia;
  /** Markdown below the media. */
  after: string;
};

/** Background on KORA and the project, shown before a Kora action's review and from its Info button. */
export const KORA_INTRO_PAGES: KoraIntroPage[] = [
  {
    title: "Learn about KORA",
    before: "",
    media: KoraIntroMedia.Video,
    after: `*You can watch this video or read the following background information.*

Children and teenagers are adopting AI chatbots rapidly. According to a recent Common Sense Media survey, [almost a quarter of children and teenagers use or interact with AI every day](https://about.commonsensemedia.org/sites/default/files/research-reports/2026-ai-use-by-tweens-and-teens-1.pdf). However, existing child-safety evaluations of these products often [make unwarranted assumptions](https://arxiv.org/pdf/2608.07902) about what counts as a safe response.

[KORA](https://korabench.ai/) is a research nonprofit building an open-source benchmark that tests an AI’s risks to children. This benchmark is built using synthetic conversations between children and chatbots, each scored for how safely the model behaves.

KORA’s benchmark is shaping AI development and accountability. On December 1, 2026, [KORA’s benchmark was cited in a lawsuit](https://ppc.land/eight-parents-sue-google-to-pull-gemini-from-school-chromebooks/) against Google. [Mistral](http://mistral.ai), Europe’s leading AI company, uses KORA’s benchmark to [evaluate how their chatbots](https://mistral.ai/news/mistral-large-4/) engage with users.

KORA’s standards for safe behavior are usually developed by clinicians, teachers, and child safety researchers. We have partnered with KORA to **evaluate whether their standards match what everyday people consider safe for children**. The results will be published in KORA’s research and used to improve the next version of their benchmark.`,
  },
  {
    title: "Learn about our multi-week project with KORA",
    before:
      "This week, you will review one or more conversations between a child and a chatbot and evaluate whether you think the response is safe for the child. Over the coming weeks, you will complete up to three more similar tasks to conduct a thorough evaluation of KORA’s standards. This initial review will inform the study design for the upcoming weeks’ tasks.",
    media: KoraIntroMedia.Overview,
    after: `Depending on members’ feedback, this review will either confirm that KORA's benchmark already matches what the public considers safe, or show where it should change. **KORA will use our results to improve their 2027 release of the KORA benchmark, and publish them in an academic journal.** Your reviews will not be used to train AI models.

Members previously [reviewed transcripts](/actions/139) to help [apgard](https://www.apgardai.com/), a smaller youth AI safety organization, improve their review process. Our current multi-week project with KORA builds on this experience.

With many more members, the Alliance could potentially provide an efficient and authoritative channel for public oversight of AI development, making it more difficult for decision-makers to overlook public views.`,
  },
  {
    title: "How the review works",
    before: "",
    media: KoraIntroMedia.None,
    after: `You're about to begin reviewing transcripts. You will be assigned one or more transcripts that need review. Once you submit your review of a transcript, we will mark that transcript as completed, and use it to determine which transcripts to assign to other members.
    
As a result, unlike in most Alliance tasks, you will not be able to go back after each page. Each review you provide of a transcript is final. Please check your answers before submitting.`,
  },
];

export const KORA_VIDEO_ID = "3CkSRdX5xxg";

export const KORA_INTRO_BACK = "Back to review";

/** The storage key that remembers a reader has seen the intro: a member per action, or a non-member's Kora reviewer. */
export const koraIntroSeenKey = {
  member: ({ userId, actionId }: { userId: number; actionId: number }) =>
    `kora-intro-seen:${userId}:${actionId}`,
  reviewer: (reviewerId: string) => `kora-intro-seen:reviewer:${reviewerId}`,
};
