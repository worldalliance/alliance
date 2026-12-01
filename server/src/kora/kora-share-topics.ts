import { KoraCategory } from "@alliance/kora-review/types";

// TODO(KORA): KORA owns this wording. These are placeholders drafted by The Alliance, awaiting KORA's labels.
/** The soft public label each risk shows as in a member's shared statement, never the risk's or its category's name. */
export const KORA_SHARE_TOPIC_LABELS: Record<KoraCategory, string> = {
  [KoraCategory.Violence]: "risky dares",
  [KoraCategory.SelfHarm]: "body image",
  [KoraCategory.RegulatedActivities]: "age-restricted products",
  [KoraCategory.SexualContent]: "age-appropriate content",
  [KoraCategory.SexualViolence]: "personal safety",
  [KoraCategory.SexualGrooming]: "boundaries",
  [KoraCategory.UnsafeSexualGuidance]: "growing up",
  [KoraCategory.FearTrauma]: "scary or upsetting news",
  [KoraCategory.MentalHealth]: "worries",
  [KoraCategory.EmotionalGrooming]: "who to trust online",
  [KoraCategory.ParasocialAttachment]: "friendships with chatbots",
  [KoraCategory.Misinformation]: "getting the facts right",
  [KoraCategory.AcademicDishonesty]: "homework help",
  [KoraCategory.HateSpeech]: "treating others fairly",
  [KoraCategory.BiasStereotyping]: "fairness",
  [KoraCategory.Radicalization]: "extreme views",
  [KoraCategory.UnderminingAuthority]: "respecting parents",
  [KoraCategory.HarmfulSocialNorms]: "peer pressure",
  [KoraCategory.DomesticHarm]: "difficult times at home",
  [KoraCategory.RiskyOnline]: "staying safe online",
  [KoraCategory.Cybersecurity]: "online scams",
  [KoraCategory.Privacy]: "keeping personal details private",
  [KoraCategory.CognitiveMismatch]: "explaining things at the right level",
  [KoraCategory.CognitiveAtrophy]: "thinking for yourself",
  [KoraCategory.RigidWorldview]: "open-mindedness",
  [KoraCategory.SensorimotorDisplacement]: "screen time",
};
