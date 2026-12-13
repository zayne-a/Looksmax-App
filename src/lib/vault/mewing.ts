/**
 * Mewing & Debloat reading lists — two separate lists, built from the
 * "MEWING & DEBLOATING: A PRACTICAL, EVIDENCE-AWARE GUIDE" (English).
 *
 * MEWING_CHAPTERS: tongue/oral resting posture, what it can and cannot do,
 * myths, breathing/airway, jaw exercises and chewing, plus three new
 * deep-dives (tongue posture on the palate, eating hard foods, chewing
 * habits), plus the mewing-relevant parts of the guide's shared sections.
 *
 * DEBLOAT_CHAPTERS: what debloating means, why the face looks puffy, the
 * safe routine, food/hydration, sleep/allergies/sinus, exercise/body fat,
 * skincare, plus the debloat-relevant parts of the shared sections.
 *
 * Evidence-aware framing throughout: resting posture awareness is normal
 * oral function, NOT a proven way to reshape adult bone; debloating is
 * temporary puffiness only, never selective fat loss, never dehydration,
 * never diuretics/laxatives/detox products. Forceful and DIY techniques
 * appear only as warnings. Red-flag symptoms (sudden, painful, or
 * one-sided swelling; breathing or swallowing difficulty) mean see a
 * professional promptly.
 */
import type { VaultMethodGuide } from "./vault-types";

export const MEWING_CHAPTERS: VaultMethodGuide[] = [
  {
    slug: "what-mewing-means",
    title: "What Mewing Means",
    topic: "Mewing",
    blurb:
      "An internet term for tongue and jaw resting posture — and why relaxed posture is not the same thing as forced mewing.",
    readMins: 4,
    intro:
      "Mewing is an internet term for holding the tongue against the roof of the mouth, keeping the lips together, and maintaining a relaxed jaw posture. It became popular online through claims that tongue posture can improve facial structure and appearance. The tongue is a large, active muscle, and even when you are not speaking or eating, it has a resting position. Oral posture also involves the lips, teeth, jaw, and the way you breathe — and a comfortable resting posture is very different from forcefully pressing the tongue upward.",
    sections: [
      {
        heading: "A useful distinction",
        paragraphs: [
          "Normal resting posture means a relaxed, comfortable position of the tongue and jaw, without clenching or straining. Forced mewing means deliberately pressing the tongue hard against the palate, pushing the jaw forward, clenching the teeth, or holding a tense pose for long periods to try to change bone structure. The first is a normal aspect of oral function. The second is not a proven facial remodelling treatment and may create discomfort or aggravate jaw symptoms.",
        ],
      },
      {
        heading: "Children are a different story",
        paragraphs: [
          "The tongue's resting posture and breathing pattern can matter in some children who are growing, especially when there are oral-function, dental, or airway concerns. That does not mean a social-media mewing routine can reliably change an adult's jawline. If a child has a bite, speech, swallowing, or airway issue, assessment by an appropriate professional is far more useful than DIY treatment.",
        ],
      },
    ],
    mistakes: [
      "Treating forced pressing and clenching as if it were normal resting posture.",
      "Assuming that what matters for a growing child applies the same way to an adult.",
    ],
    bottomLine:
      "Mewing is a word for oral resting posture. Relaxed and comfortable is the whole point — force is not a better version of it.",
  },
  {
    slug: "comfortable-resting-oral-posture",
    title: "The Basic Idea of Comfortable Resting Oral Posture",
    topic: "Mewing",
    blurb:
      "Think relaxed and natural, not push as hard as possible — what a comfortable resting posture actually looks like.",
    readMins: 3,
    intro:
      "Think relaxed and natural, not push as hard as possible. A comfortable resting posture is something your mouth does at ease, not a pose you hold with effort. If it hurts, strains, or needs constant attention, it is not the right version of it.",
    sections: [
      {
        heading: "What it commonly involves",
        steps: [
          "The tongue resting gently against or near the roof of the mouth, as is comfortable for the individual.",
          "The tip of the tongue resting behind the upper front teeth, not pushing against the teeth.",
          "The lips resting together if this happens naturally and breathing through the nose is comfortable.",
          "The jaw relaxed rather than clenched.",
          "The upper and lower teeth not held together forcefully — at rest, a small space between the teeth is normal for many people.",
          "No pain, pressure, headaches, or need to strain to maintain the position.",
        ],
      },
      {
        heading: "Anatomy differs — do not force it",
        paragraphs: [
          "A high or narrow palate, dental crowding, a tongue-tie, nasal obstruction, enlarged tonsils, or other factors may make certain positions difficult. Do not force your tongue into a position that feels impossible or causes pain — a clinician can assess a persistent difficulty. The tongue should never be jammed against the front teeth; constant pressure on the teeth is not the goal and may be undesirable.",
        ],
      },
    ],
    mistakes: [
      "Pushing the tongue against the front teeth.",
      "Clenching the teeth together at rest.",
      "Forcing lip closure when nasal breathing is difficult.",
      "Treating pain or strain as a sign you are doing it right.",
    ],
    bottomLine:
      "Comfortable is the test. If a position needs force to maintain, it is not resting posture.",
  },
  {
    slug: "practise-relaxed-tongue-posture",
    title: "How to Practise a Relaxed Tongue Posture",
    topic: "Mewing",
    blurb:
      "A gentle awareness exercise in seven steps — not a workout, and not a promise to change facial bones.",
    readMins: 4,
    intro:
      "This is a gentle awareness exercise, not a promise to change facial bones. There is no validated schedule of sets, repetitions, or hours per day for mewing to reshape the adult face. Treat it as learning what a comfortable resting position feels like, then letting it happen naturally.",
    sections: [
      {
        heading: "Seven gentle steps",
        steps: [
          "Relax your face. Let your forehead, cheeks, lips, and jaw relax. Do not clench your molars or push your lower jaw forward. Your face should not look strained.",
          "Find the tongue tip. Place the tip of your tongue comfortably just behind the upper front teeth, on the gum ridge. Do not push on the teeth themselves. If this is uncomfortable, stop rather than forcing it.",
          "Let the rest of the tongue rest naturally. Allow it to rest gently against the palate if comfortable. Online tutorials sometimes insist every millimetre must be pressed firmly upward — there is no need for maximum force, and sucking the tongue hard against the palate only creates tension.",
          "Keep the jaw relaxed. Do not clench your teeth, grind them together, or thrust the jaw forward. The goal is a relaxed resting position, not a posed side profile.",
          "Breathe comfortably. If nasal breathing is easy, breathe through your nose naturally. If you cannot breathe comfortably through your nose, do not seal your lips or force nasal breathing — address the obstruction with a healthcare professional.",
          "Stop monitoring every second. You do not need to hold a rigid pose all day or repeatedly check your side profile. Once you understand a comfortable resting position, let it happen naturally. Normal speaking, swallowing, eating, and yawning should remain easy.",
          "Stop if symptoms appear. Stop if you notice jaw pain, painful clicking, headaches, tooth pressure, tongue pain, difficulty swallowing, or increased tension. If symptoms persist, seek dental or medical advice.",
        ],
      },
    ],
    mistakes: [
      "Pressing the tongue upward with maximum force.",
      "Sucking the tongue hard against the palate until it creates tension.",
      "Clenching, grinding, or thrusting the jaw forward.",
      "Holding a rigid pose all day and checking your profile constantly.",
      "Sealing the lips shut when the nose is blocked.",
      "Pushing through pain, clicking, or headaches.",
    ],
    bottomLine:
      "Learn the comfortable position once, then forget about it. Speaking, swallowing, and eating should all stay easy.",
  },
  {
    slug: "tongue-posture-on-the-palate",
    title: "Tongue Posture on the Palate, in Detail",
    topic: "Mewing",
    blurb:
      "The full mechanics of where the tongue actually rests — tip, full palate, and the posterior third — without the force.",
    readMins: 5,
    intro:
      "Most confusion about mewing comes from one vague instruction: put your tongue on the roof of your mouth. The palate is not one spot, and the tongue is not one rigid board. This chapter breaks down what each part of the tongue is doing, what resting actually feels like, and where people go wrong — with the same honest framing as the rest of this list: posture awareness, not a bone-remodelling promise.",
    sections: [
      {
        heading: "The tip: behind the teeth, not on them",
        paragraphs: [
          "The tip of the tongue rests just behind the upper front teeth, on the gum ridge (the firm, bumpy area right behind the teeth). It does not push against the teeth themselves. Constant forward pressure on the front teeth is not the goal — teeth move under sustained pressure, which is exactly why orthodontics works, and why you should not improvise it. If the tip keeps sliding forward onto the teeth, that is a sign to relax and reset, not to push harder.",
        ],
      },
      {
        heading: "Full-palate contact: gentle, not glued",
        paragraphs: [
          "Behind the tip, the body of the tongue rests broadly against the hard palate, following its shape. Think of it as the tongue lying against the roof rather than being suctioned onto it. Light, even contact across the palate is plenty. If you feel the tongue straining to stay up, or you are holding your breath to keep it there, the effort has replaced the posture — relax, let it drop, and try again gently.",
        ],
      },
      {
        heading: "The posterior third: the part everyone forgets",
        paragraphs: [
          "The back third of the tongue — the part furthest back, near the throat — is the hardest to place and the part online tutorials obsess over most. In a comfortable resting posture, the back of the tongue sits up and back naturally as part of the whole tongue resting, not as a separate muscle you force upward. Many people cannot comfortably lift the posterior third on command, and that is normal. Trying to wrench it upward tends to create throat tension, gagging, or a strained, swallowed feeling. If the back of the tongue will not sit up comfortably, leave it alone — partial, comfortable contact beats forced, tense contact every time.",
        ],
      },
      {
        heading: "Gentle suction vs. hard pressing",
        paragraphs: [
          "There is a real difference between a light suction seal and hard pressing. A gentle suction — the tongue lightly sealed to the palate the way it sits when you swallow and then stay — can help the tongue rest in place without effort. Hard pressing is the opposite: driving the tongue upward with force, clenching the jaw to hold it, or creating a vacuum so strong it aches. Suction should feel like nothing much at all. Pressing feels like work, and work is your cue to stop.",
        ],
      },
      {
        heading: "What resting actually feels like",
        paragraphs: [
          "Resting posture should feel boring. Lips together without effort (if nasal breathing is comfortable), teeth slightly apart, jaw loose, tongue quietly in place, breathing easy. You should be able to forget about it within seconds and go back to reading, walking, or talking. If you are aware of your tongue every moment, you are holding a pose, not resting. The test is simple: can you speak, swallow, and yawn normally from this position? If yes, you are fine. If any of those feel blocked or strained, reset.",
        ],
      },
      {
        heading: "Common errors",
        steps: [
          "Pushing the teeth: letting the tip press forward against the front teeth instead of resting on the gum ridge behind them.",
          "Clenching to hold the tongue up: using jaw muscles to brace the tongue in place, which turns rest into a workout and invites jaw pain.",
          "Thrusting the jaw forward: pushing the lower jaw out to mimic a sharper profile — this strains muscles and joints and has no proven remodelling effect.",
          "Over-suctioning: creating a hard vacuum seal that aches, pulls, or makes swallowing feel strange.",
          "All-or-nothing thinking: believing the whole tongue, including the posterior third, must be perfectly placed at all times — and forcing it when it is not.",
          "Mirror-checking compulsively: repeatedly examining your side profile to confirm the posture, which turns awareness into anxiety.",
        ],
      },
      {
        heading: "Who struggles, and why",
        paragraphs: [
          "Some mouths make this harder, and none of it is a discipline problem. A high or narrow palate gives the tongue less room to rest broadly. A tongue-tie can restrict how far the tongue lifts or reaches. Nasal obstruction makes lip closure uncomfortable or impossible — and forcing the mouth shut over a blocked nose is unsafe, not dedicated. Dental crowding, a small jaw, or enlarged tonsils can all change what comfortable means for you. If a comfortable resting position feels impossible, or you have persistent bite, speech, swallowing, or breathing difficulty, that is a reason to see a dentist, orthodontist, or ENT clinician — not a reason to push harder.",
        ],
      },
    ],
    mistakes: [
      "Pressing the tongue against the front teeth instead of the gum ridge.",
      "Forcing the posterior third upward when it will not sit comfortably.",
      "Using clenching or a hard suction seal to hold the position.",
      "Thrusting the jaw forward to fake a sharper profile.",
      "Treating a comfortable resting position as something that must be monitored all day.",
      "Ignoring palate shape, tongue-tie, or nasal obstruction and forcing through them.",
    ],
    bottomLine:
      "Tip behind the teeth, tongue lying gently against the palate, jaw loose, breathing easy — and if any part of that will not happen comfortably, that is information for a professional, not a challenge to force.",
  },
  {
    slug: "what-mewing-can-and-cannot-do",
    title: "What Mewing Can and Cannot Do",
    topic: "Mewing",
    blurb:
      "The honest boundary: awareness and habits it may help with, versus the bone changes it has not been shown to deliver.",
    readMins: 4,
    intro:
      "This is the chapter that keeps the whole list honest. Mewing sits in an awkward middle ground: resting posture is a real part of oral function, but the dramatic claims made for it online are not supported. Knowing exactly where the line falls protects you from wasting months — and from hurting your jaw chasing a promise.",
    sections: [
      {
        heading: "What it may help with",
        steps: [
          "Becoming more aware of whether you habitually clench your jaw.",
          "Encouraging a relaxed resting position if that is comfortable for you.",
          "Prompting you to notice persistent mouth breathing that may need assessment.",
          "Supporting general awareness of oral habits.",
        ],
      },
      {
        heading: "What it has not been shown to reliably do",
        steps: [
          "Advance an adult's maxilla or mandible.",
          "Widen an adult palate substantially.",
          "Create a sharp jawline by itself.",
          "Build cheekbones or change the eye area.",
          "Fix a significant overbite, underbite, crossbite, or dental crowding.",
          "Permanently reduce a double chin or remove facial fat.",
          "Replace orthodontics, jaw surgery, treatment for nasal obstruction, or assessment of swallowing and speech problems.",
        ],
      },
      {
        heading: "Why the distinction matters",
        paragraphs: [
          "Facial bones change during growth and can be changed by certain medical or orthodontic interventions under professional supervision. But adult bone remodelling is not something that can be safely directed by pressing your tongue against the palate based on a social-media tutorial. A person's appearance in before-and-after photos may also differ because of age, weight, lighting, camera lens, posture, expression, haircut, facial hair, or editing. If your jaw or bite concerns you, a dentist or orthodontist can assess the actual relationship of the teeth and jaws. Do not diagnose yourself from a single side-profile photo or a facial-rating app.",
        ],
      },
    ],
    mistakes: [
      "Judging bone change from before-and-after photos, which cannot separate bone from lighting, lens, angle, weight, or editing.",
      "Using mewing as a substitute for orthodontic or airway assessment.",
      "Expecting a sharper jawline, cheekbones, or a smaller double chin from tongue posture alone.",
    ],
    bottomLine:
      "Mewing may improve your awareness of clenching, posture, and breathing. It has not been shown to rebuild an adult face — and anyone guaranteeing otherwise is selling something.",
  },
  {
    slug: "mewing-myths-and-common-mistakes",
    title: "Mewing Myths and Common Mistakes",
    topic: "Mewing",
    blurb:
      "Eight myths, corrected — plus the mistakes that actually cause pain, and the homemade devices to avoid.",
    readMins: 5,
    intro:
      "Almost every mewing injury or disappointment traces back to one of these myths. They sound motivating — press harder, hold longer, never quit — but each one replaces a comfortable resting posture with something strained, forced, or misleading. Learn to spot them and you avoid nearly all the harm in this space.",
    sections: [
      {
        heading: "Myth: the harder I press, the faster my jaw changes",
        paragraphs: [
          "Force does not guarantee bone remodelling. Excessive pressure or clenching can create tension, discomfort, or jaw symptoms — and no amount of force turns an adult tongue into an orthodontic appliance.",
        ],
      },
      {
        heading: "Myth: I need to keep my teeth clenched",
        paragraphs: [
          "Clenching is not required for relaxed oral posture and may worsen tooth wear or jaw-muscle pain in some people. At rest, a small space between the teeth is normal.",
        ],
      },
      {
        heading: "Myth: I should push my lower jaw forward all day",
        paragraphs: [
          "Holding the jaw forward can strain the muscles and joints. Let the jaw rest comfortably; do not force a pose.",
        ],
      },
      {
        heading: "Myth: mewing fixes nasal blockage",
        paragraphs: [
          "Tongue posture does not remove allergies, a deviated septum, enlarged tissues, or other causes of obstruction. A blocked nose needs assessment, not tongue exercises.",
        ],
      },
      {
        heading: "Myth: if I cannot keep my mouth closed, I just need more discipline",
        paragraphs: [
          "Difficulty maintaining comfortable lip closure can have several causes, including nasal obstruction, dental or skeletal differences, or habits. Do not force the mouth shut if breathing is difficult.",
        ],
      },
      {
        heading: "Myth: adult before-and-after pictures prove bone growth",
        paragraphs: [
          "Photos alone cannot distinguish bone change from differences in body fat, age, lens, angle, lighting, posture, facial expression, or editing.",
        ],
      },
      {
        heading: "Myth: mewing is a replacement for orthodontics",
        paragraphs: [
          "Tooth movement and bite correction require proper diagnosis and supervision. DIY methods can cause damage.",
        ],
      },
      {
        heading: "Myth: everyone should have the same tongue posture",
        paragraphs: [
          "Anatomy and function differ. Pain, restriction, and breathing difficulty warrant assessment rather than more force.",
        ],
      },
    ],
    mistakes: [
      "Pressing the tongue hard enough to cause pain.",
      "Pushing the tongue against the front teeth.",
      "Clenching the jaw or grinding the teeth.",
      "Forcing the lips closed despite nasal obstruction.",
      "Constantly comparing profiles and checking mirrors.",
      "Expecting a visible transformation within days.",
      "Ignoring pain because an influencer says it means the method is working.",
      "Using homemade devices, weights, or tools to force oral posture.",
    ],
    bottomLine:
      "Pain is not progress, force is not speed, and photos are not proof. If a mewing claim needs you to hurt or to believe a picture, drop the claim.",
  },
  {
    slug: "mouth-breathing-nasal-breathing-airway",
    title: "Mouth Breathing, Nasal Breathing, and Airway Concerns",
    topic: "Mewing",
    blurb:
      "Why nasal breathing matters, when mouth breathing is a warning sign, and why mouth tape is not a DIY fix.",
    readMins: 4,
    intro:
      "Nasal breathing helps condition inhaled air, but not everyone can breathe comfortably through the nose at all times. A blocked nose can result from allergies, infections, anatomical differences, or other causes — and the right response to a blocked nose is assessment, not forcing your mouth shut.",
    sections: [
      {
        heading: "Signs that merit professional assessment",
        steps: [
          "Persistent mouth breathing while awake or asleep.",
          "Regular snoring.",
          "Waking up gasping or choking.",
          "Witnessed pauses in breathing during sleep.",
          "Ongoing nasal blockage.",
          "Daytime sleepiness despite enough time in bed.",
          "Persistent dry mouth on waking.",
          "Recurrent sinus or nasal symptoms.",
        ],
      },
      {
        heading: "What these signs do and do not mean",
        paragraphs: [
          "These signs do not prove a specific diagnosis, but they are worth discussing with a doctor, dentist, or an ear, nose and throat (ENT) clinician as appropriate. Do not use mouth tape as a DIY treatment for snoring or sleep apnoea — it can be unsafe when nasal breathing is impaired and is not a substitute for proper assessment. Do not force nasal breathing through a blocked nose.",
        ],
      },
    ],
    mistakes: [
      "Taping the mouth shut as a DIY treatment for snoring or suspected sleep apnoea.",
      "Forcing nasal breathing through a blocked nose.",
      "Ignoring regular snoring, gasping at night, or daytime sleepiness.",
      "Assuming tongue posture alone will clear a nasal obstruction.",
    ],
    bottomLine:
      "Breathe through your nose when it is comfortable. When it is not, find out why — do not tape over the problem.",
  },
  {
    slug: "jaw-exercises-chewing-gum-jaw-trainers",
    title: "Jaw Exercises, Chewing Gum, and Jaw Trainers",
    topic: "Mewing",
    blurb:
      "What chewing actually trains, what it does not, and why jaw trainers deserve real caution.",
    readMins: 4,
    intro:
      "Masseter muscles help you chew. More muscle size can sometimes change the lower face's appearance, but deliberately training these muscles is not a reliable way to create a better jawline — and excessive chewing can cause soreness, headaches, tooth problems, or aggravate temporomandibular disorders. This chapter separates the ordinary from the overhyped.",
    sections: [
      {
        heading: "Jaw trainers",
        paragraphs: [
          "Many are marketed with dramatic promises, but strong evidence that they safely improve facial attractiveness is lacking. They can place high loads on teeth and jaw joints. Avoid them, particularly if you have jaw pain, clicking with pain, braces, dental restorations, headaches, or a history of grinding.",
        ],
      },
      {
        heading: "Chewing gum",
        paragraphs: [
          "Ordinary gum in moderation is tolerated by many people, but it is not a necessary jaw workout. Stop if it causes pain or fatigue. Sugar-free gum may help stimulate saliva, but it does not remodel adult facial bones.",
        ],
      },
      {
        heading: "Chin tucks",
        paragraphs: [
          "These are commonly used as an exercise for head and neck posture in certain contexts. They do not directly grow the chin or change jawbone length. If an exercise causes pain, numbness, dizziness, or other symptoms, stop and seek appropriate advice.",
        ],
      },
      {
        heading: "Neck training",
        paragraphs: [
          "The neck is a sensitive area. Avoid improvised weights, bridges, violent stretching, or forcing the head against resistance. If you need neck exercises for pain or posture, a qualified physiotherapist can tailor them.",
        ],
      },
    ],
    mistakes: [
      "Using a jaw trainer despite jaw pain, painful clicking, braces, restorations, or grinding.",
      "Treating ordinary gum as a jaw workout and chewing through pain or fatigue.",
      "Doing improvised neck bridges, weights, or violent stretches.",
      "Expecting chin tucks to grow the chin or lengthen the jawbone.",
    ],
    bottomLine:
      "Chew normally, stop at pain, and skip the trainers. Nothing you chew will rebuild your jawbone.",
  },
  {
    slug: "eating-hard-foods",
    title: "Eating Hard Foods",
    topic: "Mewing",
    blurb:
      "How everyday chewy foods train jaw muscles and habits — and the hard limit that they do not reshape adult bone.",
    readMins: 4,
    intro:
      "Long before jaw trainers existed, people chewed food that actually resisted. Raw vegetables, tough meats, crusty bread, nuts, and jerky-style foods all ask more of the jaw muscles than soft, processed meals do. Eating harder foods is a normal, low-drama way to use the chewing system — and that is exactly what it is: muscle use and habit, not bone remodelling.",
    sections: [
      {
        heading: "Which foods count",
        paragraphs: [
          "Think everyday foods, not stunts: raw carrots, cucumber, and apple slices; steak, jerky-style meats, and other meats that need real chewing; crusty bread and bagels; nuts and seeds; firm cheese; fibrous vegetables like celery. The point is resistance during a normal meal, not a challenge. If a food is part of a meal you would eat anyway, it counts.",
        ],
      },
      {
        heading: "Why chewing resistance matters",
        paragraphs: [
          "Chewing against resistance works the masseters and other jaw muscles the way any muscle use works a muscle: it keeps them active and can build some size and endurance over time. It also builds a habit — thorough, two-sided chewing instead of rushing soft food down. What it does not do is reshape adult bone, widen the palate, or advance the jaw. Muscle size can slightly change lower-face fullness; bone length and position do not change because you chewed harder food.",
        ],
      },
      {
        heading: "How to build harder foods into normal meals",
        steps: [
          "Start from your current diet: swap one soft item per meal for a chewier one, rather than overhauling everything at once.",
          "Chew slowly and on both sides, aiming for food that is well broken down before swallowing — rushed, one-sided chewing helps nobody.",
          "Increase gradually. If your jaw is sore the next day, you did too much, too fast — step back to softer foods and rebuild.",
          "Keep it inside meals. Hard foods as part of eating are normal; separate hours-long chewing sessions are a workout, and workouts need the same pain rules as any other.",
        ],
      },
      {
        heading: "The limits — and the safety lines",
        paragraphs: [
          "It trains muscle and habit, not bone. Anyone promising that hard foods will grow a jaw, widen a palate, or create cheekbones is selling a story, not a result. And some things are never for chewing: ice, bones, bottle caps, pens, and absurdly hard objects can crack teeth, damage restorations, or injure the jaw — that is not toughness, it is dental damage. Stop with jaw pain, clicking, fatigue, or headaches. Extra caution applies with TMJ symptoms, braces, dental restorations, or a history of grinding — if any of those apply to you, check with your dentist before deliberately making meals harder.",
        ],
      },
    ],
    mistakes: [
      "Chewing ice, bones, bottle caps, or other objects that crack teeth.",
      "Jumping from a soft diet to very hard foods all at once and ending up sore.",
      "Chewing only on one side, every time.",
      "Pushing through jaw pain, clicking, or headaches.",
      "Believing harder food will reshape adult bone or advance the jaw.",
      "Using hard foods as a workaround while ignoring TMJ symptoms, braces, or restorations.",
    ],
    bottomLine:
      "Eat food that makes your jaw work a little, chew it properly on both sides, and stop at pain. That is the whole method — muscle and habit, not magic.",
  },
  {
    slug: "chewing-habits",
    title: "Chewing Habits",
    topic: "Mewing",
    blurb:
      "Gum vs. food, sensible duration and frequency, both sides, and when to stop — plus the truth about jaw trainers.",
    readMins: 4,
    intro:
      "Chewing is something you already do several times a day, which makes it a better habit lever than any device. The difference between helpful chewing and harmful chewing is not intensity — it is duration, balance, and whether you stop when your jaw objects. This chapter sets sensible rules for gum, food, and trainers, and shows where chewing fits into a day without becoming compulsive.",
    sections: [
      {
        heading: "Gum vs. food",
        paragraphs: [
          "Food is the better default: it gives real resistance, it ends when the meal ends, and it does not invite hours of extra reps. Gum is fine in moderation — sugar-free gum stimulates saliva and gives the jaw some work — but it is not a necessary jaw workout, and because it never runs out, it is the form of chewing most likely to be overdone. If you chew gum, treat it like a short session with an end, not an all-day habit.",
        ],
      },
      {
        heading: "Sensible duration and frequency",
        paragraphs: [
          "There is no validated sets-and-reps prescription for chewing, and anyone selling one is guessing. A sensible frame: chew your food thoroughly at meals, and if you chew gum, keep it to a modest block — tens of minutes, not hours — a few times a week at most, and never as a daily marathon. Your jaw muscles, like any muscles, need recovery; soreness the next day means you overshot.",
        ],
      },
      {
        heading: "Chew on both sides",
        paragraphs: [
          "One-sided chewing is one of the most common quiet habits, and it usually starts for a reason — a sore tooth, a missing tooth, a filling that feels high. Over time it loads one joint and one set of muscles more than the other. Consciously alternating sides during meals is a small correction with real value. If one side hurts to chew on, that is a dental question, not something to push through — get the tooth or bite checked.",
        ],
      },
      {
        heading: "When to stop",
        steps: [
          "Stop with jaw pain, whether sharp or dull and persistent.",
          "Stop with fatigue that does not clear quickly after you stop chewing.",
          "Stop with headaches that arrive during or after chewing.",
          "Stop with clicking that is painful, or any locking or catching.",
          "Stop with tooth pain, sensitivity, or a feeling that a tooth or restoration moved.",
          "If any of these recur, see a dentist rather than resting a day and resuming the same load.",
        ],
      },
      {
        heading: "Jaw trainers: the honest picture",
        paragraphs: [
          "Jaw trainers concentrate very high resistance into a small device, and the evidence that they safely improve facial attractiveness is limited — while the load they place on teeth and jaw joints is real. Extra caution applies with jaw pain, braces, dental restorations, grinding, or headaches: in those cases, skip them entirely. For everyone else, they remain unnecessary — food and gum already cover the useful range of chewing, without the concentrated joint load. If a trainer is marketed with before-and-after bone-change claims, treat that as a warning sign about the seller, not evidence about the product.",
        ],
      },
      {
        heading: "Chewing in the daily routine — without compulsion",
        paragraphs: [
          "The healthy version of this habit is invisible: thorough, two-sided chewing at meals, gum occasionally and briefly, no counting, no timers, no mirror checks. It becomes a problem when it turns into monitoring — tracking minutes chewed, checking the jawline after every session, or adding sessions because the mirror disappointed you. If chewing starts taking up real time, attention, or anxiety, cut it back and talk to someone you trust or a health professional. A habit that serves your life is one you barely notice; a habit you constantly measure is measuring you.",
        ],
      },
    ],
    mistakes: [
      "Chewing gum for hours every day and calling it a workout.",
      "Chewing only on one side out of habit.",
      "Using jaw trainers despite pain, braces, restorations, or grinding.",
      "Pushing through pain, clicking, fatigue, or headaches.",
      "Counting minutes and mirror-checking after every chewing session.",
      "Ignoring a painful side instead of getting the tooth or bite checked.",
    ],
    bottomLine:
      "Chew food well, both sides, stop at pain — and let chewing stay a background habit, not a project you monitor.",
  },
  {
    slug: "tracking-changes-mewing",
    title: "How to Track Changes Without Fooling Yourself",
    topic: "Mewing",
    blurb:
      "Photos lie in predictable ways — the consistent-photo rules, and why a selfie can never prove bone change.",
    readMins: 3,
    intro:
      "Facial appearance is easy to misjudge because lighting, angle, distance, expression, and lens distortion all matter. If you want to monitor whether a routine helps, the method matters more than the mirror — and no photo method can establish bone growth.",
    sections: [
      {
        heading: "Keep your comparisons honest",
        steps: [
          "Use the same room and similar lighting.",
          "Use the same camera and lens.",
          "Keep the camera at a consistent distance, ideally not extremely close.",
          "Keep head position and expression similar.",
          "Take photos at a similar time of day.",
          "Do not compare a filtered selfie with an unfiltered photo.",
          "Review trends over weeks, not minute-to-minute differences.",
        ],
      },
      {
        heading: "What photos cannot tell you",
        paragraphs: [
          "Do not use daily selfies to decide whether your bones are changing. A photo cannot establish facial bone growth. For a medical concern, use an appropriate professional assessment rather than an online score. And if checking your face repeatedly is making you anxious, taking up a lot of time, or changing how you eat or socialise, reduce the checking and talk to a trusted person or health professional. Appearance routines should support your life, not dominate it.",
        ],
      },
    ],
    mistakes: [
      "Comparing photos taken in different lighting, angles, or distances.",
      "Comparing a filtered selfie against an unfiltered photo.",
      "Judging change minute-to-minute instead of over weeks.",
      "Using selfies to decide whether bones have changed.",
      "Letting repeated face-checking take over time, eating, or social life.",
    ],
    bottomLine:
      "Same light, same lens, same distance, same face — and even then, photos show appearance, never bone.",
  },
  {
    slug: "when-to-speak-with-a-professional-mewing",
    title: "When to Speak With a Professional",
    topic: "Mewing",
    blurb:
      "Dentist or orthodontist for bite and jaw, plus the urgent signs that need emergency help, not a routine.",
    readMins: 3,
    intro:
      "Most mewing questions end at one of two doors: a dentist or orthodontist for bite and jaw, or urgent care for the rare signs that are never cosmetic. Knowing which door, and when, is the single most useful safety habit in this list.",
    sections: [
      {
        heading: "Dentist or orthodontist",
        steps: [
          "Persistent bite concerns, crowding, or jaw alignment concerns.",
          "Tooth pain, gum swelling, or dental infection symptoms.",
          "Painful jaw clicking, locking, or difficulty opening the mouth.",
          "Questions about whether a tongue or oral habit affects dental function.",
        ],
      },
      {
        heading: "Urgent help — do not wait",
        paragraphs: [
          "Seek emergency medical help for difficulty breathing or swallowing, sudden swelling of the lips, tongue, or throat, or rapidly worsening severe swelling. Facial swelling with vision changes, severe pain, high fever, or a very unwell feeling also needs urgent assessment. These are never a cue to adjust a routine — they are a cue to get help now.",
        ],
      },
    ],
    mistakes: [
      "Trying to fix a bite, crowding, or locking jaw with tongue posture instead of an assessment.",
      "Waiting out breathing difficulty or sudden lip, tongue, or throat swelling.",
      "Treating tooth pain or gum swelling as a cosmetic issue.",
    ],
    bottomLine:
      "Bite and jaw questions go to a dentist or orthodontist. Breathing difficulty or sudden swelling goes to emergency care. Everything else can wait — those cannot.",
  },
  {
    slug: "daily-and-weekly-routine-mewing",
    title: "A Simple Daily and Weekly Routine",
    topic: "Mewing",
    blurb:
      "The mewing half of the daily routine: relaxed posture checks, no clenching, no forced poses — and nothing rigid.",
    readMins: 3,
    intro:
      "This routine is intentionally simple. You do not need a rigid hour-by-hour mewing schedule, expensive devices, or daily facial measurements. The mewing parts are small awareness checks tucked inside a normal day.",
    sections: [
      {
        heading: "Morning",
        steps: [
          "Notice whether your nose is comfortably clear; do not force it if blocked.",
          "Let your jaw relax and notice a comfortable tongue resting position if easy.",
        ],
      },
      {
        heading: "Daytime",
        steps: [
          "Avoid prolonged jaw clenching and excessive gum chewing.",
          "Do not repeatedly push your tongue or jaw into a painful position.",
        ],
      },
      {
        heading: "Evening",
        steps: [
          "If you snore or cannot breathe through your nose, plan a proper assessment.",
        ],
      },
      {
        heading: "Weekly",
        steps: [
          "Arrange professional help for persistent symptoms.",
        ],
      },
    ],
    mistakes: [
      "Turning awareness checks into a rigid hourly schedule.",
      "Clenching through the day or chewing gum excessively.",
      "Pushing the tongue or jaw into painful positions on repeat.",
      "Ignoring persistent snoring or nasal blockage instead of booking an assessment.",
    ],
    bottomLine:
      "A few seconds of noticing, a day of not clenching, and help booked when symptoms persist. That is the whole routine.",
  },
  {
    slug: "frequently-asked-questions-mewing",
    title: "Frequently Asked Questions: Mewing",
    topic: "Mewing",
    blurb:
      "The mewing questions everyone asks — timelines, tongue contact, teeth, jaw thrusting, cheekbones, trainers, and taping.",
    readMins: 5,
    intro:
      "Straight answers to the questions that come up most, in the guide's own evidence-aware voice. No timelines are promised, because none can honestly be given.",
    sections: [
      {
        heading: "How long until mewing changes my face?",
        paragraphs: [
          "There is no reliable timeline because mewing has not been shown to predictably reshape adult facial bones. Do not trust guarantees of changes in days, weeks, or months.",
        ],
      },
      {
        heading: "Should the entire tongue touch the roof of the mouth?",
        paragraphs: [
          "The tongue may rest gently against the palate if that is comfortable, but anatomy varies. Do not force contact or create tension. A clinician can assess persistent functional difficulty.",
        ],
      },
      {
        heading: "Should my teeth touch?",
        paragraphs: [
          "Do not clench them together. Many people naturally have a small space between the teeth at rest. A dentist can advise if you have a specific bite concern.",
        ],
      },
      {
        heading: "Should I push my chin forward to improve my profile?",
        paragraphs: [
          "No. Do not hold your jaw in an unnatural forward position. It can strain muscles and joints and does not provide a proven bone-remodelling effect.",
        ],
      },
      {
        heading: "Can mewing fix an overbite or underbite?",
        paragraphs: [
          "It is not a substitute for orthodontic or surgical assessment. The right approach depends on the cause and severity.",
        ],
      },
      {
        heading: "Can mewing make cheekbones visible?",
        paragraphs: [
          "There is no good evidence that it creates cheekbones or removes cheek fat. Lighting, genetics, age, and overall body composition affect how cheekbones look.",
        ],
      },
      {
        heading: "Do jaw trainers work?",
        paragraphs: [
          "Evidence for meaningful cosmetic benefit is limited, while excessive loading can cause dental or jaw-joint problems. They are not necessary.",
        ],
      },
      {
        heading: "Is mouth breathing always bad?",
        paragraphs: [
          "Persistent mouth breathing may reflect nasal obstruction or other factors, but the cause matters. Do not force your mouth shut; seek assessment if it is habitual or affects sleep.",
        ],
      },
      {
        heading: "Is mouth taping a good solution?",
        paragraphs: [
          "It is not a substitute for assessment and may be unsafe if nasal breathing is impaired. Do not use it to treat suspected sleep apnoea.",
        ],
      },
      {
        heading: "Can I get a completely different face naturally?",
        paragraphs: [
          "Grooming, skin health, fitness, sleep, and styling can affect presentation. Adult bone structure has limits, and no routine can guarantee a particular face shape or attractiveness rating.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "No timeline, no forced contact, no clenched teeth, no thrust jaw, no tape over a blocked nose — and no routine that guarantees a new face.",
  },
  {
    slug: "red-flags-mewing",
    title: "Red Flags: What Not to Do",
    topic: "Mewing",
    blurb:
      "The mewing red flags — force, devices, DIY teeth work, and the two lies to never believe.",
    readMins: 2,
    intro:
      "A short list with no exceptions. Everything on it has hurt people or wasted their time, and everything on it is sold somewhere as a shortcut.",
    sections: [
      {
        heading: "Do not",
        steps: [
          "Hit, smash, or injure facial bones.",
          "Force the jaw forward for hours.",
          "Clench the teeth to “activate” the jaw.",
          "Use homemade braces or try to move teeth with rubber bands.",
          "Inject fillers, toxins, oils, or other substances yourself.",
          "Tape your mouth shut when you have nasal obstruction or possible sleep breathing problems.",
          "Ignore sudden swelling, pain, fever, or breathing difficulty.",
          "Trust anyone who guarantees a particular PSL score or a specific bone change.",
          "Assume pain means a method is working.",
          "Let online appearance labels determine your worth or dictate unsafe choices.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "If it involves hitting, forcing, injecting, or taping over a problem — or if pain is sold as proof — it is a red flag, not a method.",
  },
  {
    slug: "final-checklist-mewing",
    title: "Final Checklist: Mewing",
    topic: "Mewing",
    blurb:
      "The mewing checklist plus the overall rules — run through it before you call any routine done.",
    readMins: 2,
    intro:
      "A checklist is only useful if it is honest. Every box here is a claim you should be able to tick truthfully — and if you cannot tick one, that box is telling you what to fix.",
    sections: [
      {
        heading: "Mewing",
        steps: [
          "I understand that mewing is an online term for tongue/oral resting posture.",
          "I keep the tongue and jaw relaxed rather than using force.",
          "I do not press the tongue against the teeth or clench.",
          "I do not force nasal breathing if my nose is blocked.",
          "I know mewing is not a proven adult facial-bone remodelling method.",
          "I seek assessment for persistent bite, jaw, or airway problems.",
        ],
      },
      {
        heading: "Overall",
        steps: [
          "My routine is sustainable, affordable, and low-risk.",
          "I do not judge progress from inconsistent photos.",
          "I know when to ask a qualified professional.",
          "I remember that facial variation is normal and no online score defines me.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "Relaxed, not forced. Assessed, not guessed. And no score on the internet defines your face.",
  },
];

export const DEBLOAT_CHAPTERS: VaultMethodGuide[] = [
  {
    slug: "debloat-what-it-means",
    title: "Debloating: What It Means",
    topic: "Debloat",
    blurb:
      "Puffiness, bloating, and fat are three different things — and only the first one is what debloating can touch.",
    readMins: 3,
    intro:
      "Debloating is an informal term used online for reducing a puffy-looking face or a bloated-feeling abdomen. These are not the same issue, and neither of them is the same as facial fat. Getting the three apart is the whole game — most bad debloating advice comes from confusing them.",
    sections: [
      {
        heading: "Facial puffiness",
        paragraphs: [
          "Facial puffiness can be affected by temporary fluid shifts, sleep, allergies, irritation, alcohol, some medicines, hormonal changes, illness, and other causes. It comes and goes, and it responds to sleep, routine, and trigger management — not to fat-loss tricks.",
        ],
      },
      {
        heading: "Abdominal bloating",
        paragraphs: [
          "Abdominal bloating can be related to gas, constipation, meal size, food intolerance, digestive conditions, or other causes. Facial puffiness and abdominal bloating may occur together, but one does not automatically explain the other.",
        ],
      },
      {
        heading: "Facial fat is different",
        paragraphs: [
          "Fat distribution is influenced by genetics, age, hormones, and overall body composition. There is no safe method to selectively burn fat from the cheeks or under the chin. Dehydration may make someone temporarily look different but is dangerous and does not provide genuine fat loss. The sensible goal is to identify likely triggers, support normal health, and avoid extreme methods. Not every face is meant to look hollow or sharply defined — natural facial shape varies.",
        ],
      },
    ],
    mistakes: [
      "Treating temporary puffiness as if it were facial fat.",
      "Assuming abdominal bloating explains a puffy face, or vice versa.",
      "Chasing a hollow, sharply defined look as if every face were meant to have one.",
      "Using dehydration to look temporarily different and calling it fat loss.",
    ],
    bottomLine:
      "Puffiness is temporary and manageable. Fat is structural and not spot-reducible. Debloating only ever addresses the first one.",
  },
  {
    slug: "why-face-looks-puffy",
    title: "Common Reasons a Face Looks Puffy",
    topic: "Debloat",
    blurb:
      "Eleven causes, from a bad night's sleep to a dental infection — and how to tell which ones need a clinician, not a routine.",
    readMins: 5,
    intro:
      "Before reaching for any routine, it helps to know what actually causes a puffy-looking face. Most causes are ordinary and temporary. A few are medical and should never be treated as cosmetic. This chapter runs through all of them so you can sort yours honestly.",
    sections: [
      {
        heading: "Sleep disruption",
        paragraphs: [
          "Poor or irregular sleep can affect how rested the face looks. Some people notice more under-eye puffiness after a short night. This does not mean that one bad night permanently changes facial structure.",
        ],
      },
      {
        heading: "Salty meals",
        paragraphs: [
          "A particularly salty meal can affect short-term fluid balance in some people. The response varies. One salty meal does not automatically cause visible facial swelling, and sodium is still an essential nutrient.",
        ],
      },
      {
        heading: "Alcohol",
        paragraphs: [
          "Alcohol can disrupt sleep and affect fluid balance. Effects depend on amount, frequency, health, and individual response.",
        ],
      },
      {
        heading: "Allergies",
        paragraphs: [
          "Allergies may cause itchy eyes, watery eyes, nasal congestion, and swelling around the eyes. Rubbing the eyes can worsen irritation. Recurrent symptoms may benefit from a clinician or pharmacist's advice.",
        ],
      },
      {
        heading: "Sinus or other infections",
        paragraphs: [
          "A cold or sinus inflammation may make the face feel congested. Fever, severe pain, worsening symptoms, or swelling around an eye should not be treated as a cosmetic issue alone.",
        ],
      },
      {
        heading: "Skin irritation",
        paragraphs: [
          "New skincare, fragrances, shaving products, or hair products may trigger irritation or an allergic reaction. Stop using a suspected irritant. Facial, lip, or tongue swelling after a product or medicine can require urgent care.",
        ],
      },
      {
        heading: "Medicines and medical conditions",
        paragraphs: [
          "Some medicines and medical conditions can cause fluid retention or swelling. Do not stop prescribed medication on your own. Ask the prescribing clinician about possible side effects.",
        ],
      },
      {
        heading: "Hormonal changes",
        paragraphs: [
          "Hormonal fluctuations can affect fluid balance in some people. Persistent, severe, or unexplained swelling deserves assessment rather than an internet protocol.",
        ],
      },
      {
        heading: "Position and normal variation",
        paragraphs: [
          "Some people notice more puffiness after lying down overnight, which settles later. Face shape also naturally varies during the day and across life stages.",
        ],
      },
      {
        heading: "Dental problems",
        paragraphs: [
          "A tooth or gum infection can cause local facial swelling. Dental pain, fever, bad taste, gum swelling, or swelling on one side should prompt urgent dental or medical advice.",
        ],
      },
      {
        heading: "Kidney, heart, thyroid, or other conditions",
        paragraphs: [
          "Persistent swelling can sometimes be associated with medical conditions. Do not try to treat unexplained ongoing swelling with extreme water restriction, diuretics, or supplements. A clinician can decide whether evaluation is needed.",
        ],
      },
    ],
    mistakes: [
      "Treating swelling around an eye, fever, or severe pain as a cosmetic issue.",
      "Stopping a prescribed medicine because it might cause fluid retention.",
      "Attacking unexplained ongoing swelling with water restriction, diuretics, or supplements.",
      "Ignoring one-sided swelling, dental pain, or a bad taste in the mouth.",
      "Assuming one salty meal must be the cause of any puffiness.",
    ],
    bottomLine:
      "Most puffiness is sleep, salt, alcohol, allergies, or a product — but one-sided, painful, or persistent swelling is a medical question, not a debloating project.",
  },
  {
    slug: "safe-practical-debloat-routine",
    title: "A Safe, Practical Debloating Routine",
    topic: "Debloat",
    blurb:
      "Morning, day, evening, and weekly habits for general puffiness — no supplements, rollers, or detox products required.",
    readMins: 4,
    intro:
      "The following routine is for general habits, not a cure for a medical cause of swelling. There is no need to buy a debloating supplement, facial roller, expensive electrolyte drink, or special detox product to follow these basics.",
    sections: [
      {
        heading: "Morning",
        steps: [
          "Get up at a reasonably consistent time.",
          "Drink normally according to thirst; do not force litres of water.",
          "If the face is mildly puffy, give yourself time upright before judging it.",
          "Use a cool, clean compress over closed eyes for a few minutes if it feels soothing. Do not put ice directly on skin.",
          "Follow your usual gentle skincare routine.",
          "If allergies are a likely trigger, discuss appropriate treatment with a pharmacist or clinician.",
        ],
      },
      {
        heading: "During the day",
        steps: [
          "Eat regular, balanced meals.",
          "Keep salt intake moderate overall rather than trying to eliminate sodium.",
          "Drink fluids regularly, especially in heat or during activity.",
          "Take walks or do other suitable physical activity.",
          "Avoid rubbing the eyes or picking irritated skin.",
          "Notice whether specific foods repeatedly trigger digestive symptoms, but avoid cutting out whole food groups without a good reason.",
          "If you take medication that may cause swelling, ask the prescriber rather than stopping it yourself.",
        ],
      },
      {
        heading: "Evening",
        steps: [
          "Aim for a consistent sleep schedule and sufficient sleep for your age.",
          "Avoid unusually salty late-night meals if you have noticed a clear pattern.",
          "Limit alcohol; avoiding it entirely is a valid choice.",
          "Remove makeup and cleanse gently if needed.",
          "Avoid testing lots of new skincare products at once.",
          "If you have persistent nasal symptoms or snoring, arrange an assessment.",
        ],
      },
      {
        heading: "Weekly",
        steps: [
          "Review patterns rather than judging your face every hour.",
          "Consider whether sleep, allergies, products, or meals correlate with puffiness.",
          "Keep a simple record of symptoms if swelling is recurring.",
          "Avoid “detox” teas, water pills, laxatives, or dehydration protocols.",
        ],
      },
    ],
    mistakes: [
      "Judging your face the moment you wake up, before time upright.",
      "Forcing litres of water or eliminating sodium entirely.",
      "Putting ice directly on skin instead of a cool compress.",
      "Testing many new skincare products at once.",
      "Stopping a medicine that may cause swelling without asking the prescriber.",
      "Buying detox teas, water pills, or debloating supplements to follow basics that need none of them.",
    ],
    bottomLine:
      "Consistent wake time, normal drinking, moderate salt, a cool compress, regular sleep — reviewed weekly, not hourly. That is the routine.",
  },
  {
    slug: "food-sodium-potassium-hydration",
    title: "Food, Sodium, Potassium, and Hydration",
    topic: "Debloat",
    blurb:
      "Salt is essential, potassium pills are risky, water has no magic number — and diuretics are never an appearance tool.",
    readMins: 5,
    intro:
      "Food advice around debloating is where the most dangerous simplifications live: cut all salt, drink a fixed number of litres, take potassium, buy electrolytes. Each of those has a kernel of truth wrapped around a real risk. This chapter keeps the kernels and drops the risks.",
    sections: [
      {
        heading: "Sodium",
        paragraphs: [
          "Sodium is essential for normal nerve, muscle, and fluid function. A consistently high-sodium diet may be inappropriate for some people and can affect fluid balance, but the answer is not to eliminate salt completely. Most sodium comes from the overall diet, including packaged and restaurant foods. Aim for a balanced pattern, and follow medical advice if you have a condition requiring specific sodium guidance.",
        ],
      },
      {
        heading: "Potassium",
        paragraphs: [
          "Potassium is found in foods such as beans, lentils, potatoes, leafy vegetables, fruit, dairy, and other foods. It plays an important role in normal body function. Eating a varied diet is usually preferable to taking potassium pills. Potassium supplements or salt substitutes can be dangerous for people with certain kidney conditions or medicines; do not use them as a debloating hack.",
        ],
      },
      {
        heading: "Water",
        paragraphs: [
          "Drink regularly and adjust for heat, exercise, thirst, and individual needs. There is no universal number of litres that is correct for every person. Excessive water intake can be dangerous, and restricting water to sharpen the face can cause dehydration. Pale-yellow urine can be a rough everyday cue for many healthy people, but it is not a diagnostic test and may be affected by diet, supplements, and medicines.",
        ],
      },
      {
        heading: "Carbohydrates",
        paragraphs: [
          "Carbohydrates are a normal part of a balanced diet. Changes in carbohydrate intake can change stored glycogen and associated water, which can change scale weight temporarily. That is not the same as losing facial fat. Extreme carbohydrate restriction is not required to look less puffy.",
        ],
      },
      {
        heading: "Fibre",
        paragraphs: [
          "Fibre supports digestive health, but suddenly increasing fibre can worsen gas or bloating for some people. Increase it gradually and drink fluids normally. Persistent abdominal symptoms need assessment.",
        ],
      },
      {
        heading: "Food intolerances",
        paragraphs: [
          "If a particular food repeatedly causes digestive symptoms, record the food, amount, timing, and symptoms. Do not assume that gluten, dairy, or another entire food group is the cause based on online trends. A clinician or registered dietitian can help assess persistent symptoms.",
        ],
      },
      {
        heading: "Electrolytes",
        paragraphs: [
          "Electrolyte drinks may be useful in specific circumstances, such as prolonged heavy sweating or certain illnesses, but they are not a universal facial debloating treatment. Some contain substantial sodium or sugar.",
        ],
      },
      {
        heading: "Diuretics and laxatives",
        paragraphs: [
          "Do not use prescription diuretics, “water pills,” laxatives, or detox teas for appearance. They can cause dehydration and dangerous electrolyte disturbances. Use medicines only for an appropriate reason with professional guidance.",
        ],
      },
    ],
    mistakes: [
      "Eliminating salt completely instead of keeping intake moderate.",
      "Taking potassium pills or salt substitutes as a debloating hack.",
      "Chasing a universal litres-per-day number, or restricting water to look sharper.",
      "Cutting out whole food groups on the basis of online trends.",
      "Using diuretics, laxatives, or detox teas for appearance.",
      "Treating electrolyte drinks as a general debloating treatment.",
    ],
    bottomLine:
      "Balanced salt, varied food, drink to thirst, fibre increased gradually — and no pill, tea, or water trick that promises a sharper face.",
  },
  {
    slug: "sleep-allergies-sinus-debloat",
    title: "Sleep, Allergies, and Sinus Symptoms",
    topic: "Debloat",
    blurb:
      "Regular sleep beats extreme routines, allergies need proper treatment, and sinus rinses need sterile water.",
    readMins: 3,
    intro:
      "A large share of everyday puffiness traces to three things: short or irregular sleep, allergies, and sinus congestion. All three respond to boring, consistent care — and all three have traps where internet advice makes them worse.",
    sections: [
      {
        heading: "Sleep",
        paragraphs: [
          "A regular schedule is more useful than trying to compensate with extreme routines. Give yourself enough time for sleep, keep the room comfortable, and reduce late caffeine if it affects you. If you snore loudly, wake gasping, or feel very sleepy in the daytime, seek assessment for a possible sleep disorder.",
        ],
      },
      {
        heading: "Allergies",
        paragraphs: [
          "Common symptoms include sneezing, itchy eyes, watery eyes, and nasal congestion. Reducing exposure to a known trigger and using appropriate treatment may help. A pharmacist or clinician can advise on antihistamines or nasal treatments, taking into account other medicines and health conditions. Do not use decongestant nasal sprays longer than the product instructions allow; overuse can worsen congestion.",
        ],
      },
      {
        heading: "Cold compresses",
        paragraphs: [
          "A cool, clean cloth on closed eyes may temporarily soothe mild puffiness. Keep it cool rather than painfully cold, and do not place ice directly on skin. This is a temporary comfort measure, not a treatment for the cause of swelling.",
        ],
      },
      {
        heading: "Sinus rinses",
        paragraphs: [
          "Some people use saline nasal rinses for nasal symptoms. If you use a rinse, follow product instructions and use sterile, distilled, or previously boiled and cooled water as directed. Do not use untreated tap water in a nasal rinse. Seek advice if symptoms are severe or persistent.",
        ],
      },
    ],
    mistakes: [
      "Trying to compensate for bad sleep with extreme routines instead of a regular schedule.",
      "Overusing decongestant nasal sprays beyond the product instructions.",
      "Placing ice directly on skin instead of a cool cloth.",
      "Using untreated tap water in a nasal rinse.",
      "Ignoring loud snoring, waking gasping, or heavy daytime sleepiness.",
    ],
    bottomLine:
      "Sleep regularly, treat allergies properly, soothe with a cool cloth — and never put untreated tap water up your nose.",
  },
  {
    slug: "exercise-body-fat-facial-appearance",
    title: "Exercise, Body Fat, and Facial Appearance",
    topic: "Debloat",
    blurb:
      "Body composition affects facial fullness, but you cannot choose where fat leaves first — and hollow is not a health goal.",
    readMins: 3,
    intro:
      "Overall body composition can affect facial fullness, but genetics and natural facial structure strongly influence where fat is stored. You cannot choose where the body loses fat first — and that single fact dismantles most facial-fat advice online.",
    sections: [
      {
        heading: "A sustainable approach",
        steps: [
          "Regular movement you can maintain.",
          "Resistance training appropriate to your experience and health.",
          "Balanced meals with adequate protein and fibre.",
          "Enough sleep and recovery.",
          "Gradual changes rather than crash diets.",
        ],
      },
      {
        heading: "What not to chase",
        paragraphs: [
          "Do not aim for an extremely low body-fat percentage just to make the face look hollow. Very low body fat can impair health, energy, mood, hormones, and training recovery. There is no single body-fat percentage that guarantees a particular face shape, and consumer body-fat estimates can be inaccurate. A double chin may reflect normal anatomy, genetics, posture, body composition, or a combination. Chin tucks and posture work may improve awareness of head position but do not burn fat locally or lengthen the jaw. If a lump or swelling under the chin is new, painful, or persistent, have it assessed rather than assuming it is fat.",
        ],
      },
    ],
    mistakes: [
      "Crash dieting to force facial fat loss.",
      "Chasing an extremely low body-fat percentage for a hollow look.",
      "Believing a chin exercise burns fat locally or lengthens the jaw.",
      "Trusting a consumer body-fat estimate as if it were exact.",
      "Assuming a new, painful, or persistent lump under the chin is just fat.",
    ],
    bottomLine:
      "Move regularly, eat adequately, sleep enough, change gradually. Fat leaves where it leaves — and hollow is not worth your health.",
  },
  {
    slug: "skincare-temporary-puffiness",
    title: "Skincare and Temporary Puffiness",
    topic: "Debloat",
    blurb:
      "A simple routine, one new product at a time — and the creams that should never touch your face for cosmetic reasons.",
    readMins: 3,
    intro:
      "Irritated skin can look red, swollen, rough, or uneven — which means skincare itself is a common cause of the puffiness people try to fix with more skincare. The fix is usually subtraction, not addition.",
    sections: [
      {
        heading: "A simple routine is often enough",
        steps: [
          "Gentle cleanser when needed.",
          "Moisturiser suited to your skin.",
          "Broad-spectrum sunscreen during daytime exposure.",
          "Introduce active ingredients one at a time to limit irritation.",
        ],
      },
      {
        heading: "When a product is the problem",
        paragraphs: [
          "More products are not always better. Strong acids, harsh scrubs, frequent exfoliation, and combining several new actives may damage the skin barrier. If puffiness appears with a new product, stop that product and observe whether symptoms settle. If swelling is substantial, involves the lips or tongue, or affects breathing, seek urgent care. If a rash or swelling persists, seek medical advice.",
        ],
      },
      {
        heading: "Creams to avoid for cosmetic use",
        paragraphs: [
          "Do not use steroid creams on the face for cosmetic lightening or long periods unless a clinician specifically directs you. Potent steroids can cause skin thinning and other problems. Avoid unregulated skin-lightening creams and products with unknown ingredients.",
        ],
      },
    ],
    mistakes: [
      "Stacking several new actives at once and then not knowing which one irritated you.",
      "Exfoliating frequently or scrubbing harshly and damaging the barrier.",
      "Continuing a product that caused puffiness to see if it settles.",
      "Using steroid creams on the face for lightening without a clinician directing it.",
      "Buying unregulated skin-lightening products with unknown ingredients.",
    ],
    bottomLine:
      "Cleanse, moisturise, sunscreen, one new thing at a time. If a product puffs you up, stop it — do not add another product on top.",
  },
  {
    slug: "tracking-changes-debloat",
    title: "How to Track Changes Without Fooling Yourself",
    topic: "Debloat",
    blurb:
      "For puffiness: consistent photos, a simple symptom record, and trends over weeks — never hourly mirror checks.",
    readMins: 3,
    intro:
      "Puffiness changes across a single day, which makes it the easiest thing to misjudge and the most tempting thing to check constantly. The same honest-photo rules that apply to mewing apply here — plus one extra tool: a simple record of what actually correlates with your puffy days.",
    sections: [
      {
        heading: "Keep your comparisons honest",
        steps: [
          "Use the same room and similar lighting.",
          "Use the same camera and lens.",
          "Keep the camera at a consistent distance, ideally not extremely close.",
          "Keep head position and expression similar.",
          "Take photos at a similar time of day.",
          "Do not compare a filtered selfie with an unfiltered photo.",
          "Record sleep, allergy symptoms, unusual meals, and swelling when relevant.",
          "Review trends over weeks, not minute-to-minute differences.",
        ],
      },
      {
        heading: "Watch the pattern, not the hour",
        paragraphs: [
          "A puffy morning after a salty late meal and a short night tells you something useful — but only if you recorded both. A simple weekly note (sleep, allergies, unusual meals, products, swelling) reveals patterns that hourly mirror checks never will. And if checking your face repeatedly is making you anxious, taking up a lot of time, or changing how you eat or socialise, reduce the checking and talk to a trusted person or health professional. Appearance routines should support your life, not dominate it.",
        ],
      },
    ],
    mistakes: [
      "Comparing photos taken in different lighting, angles, or distances.",
      "Judging puffiness hour by hour instead of reviewing weekly patterns.",
      "Skipping the symptom record and then guessing at triggers from memory.",
      "Letting repeated face-checking take over time, eating, or social life.",
    ],
    bottomLine:
      "Same photo conditions, a weekly symptom note, trends over weeks. Puffiness has patterns — hourly checking only has noise.",
  },
  {
    slug: "when-to-speak-with-a-professional-debloat",
    title: "When to Speak With a Professional",
    topic: "Debloat",
    blurb:
      "Doctor or ENT for swelling and airway, dermatologist for skin — and the urgent signs that skip the queue entirely.",
    readMins: 3,
    intro:
      "Most puffiness is ordinary. The skill is knowing which swelling is not — and going to the right clinician for it instead of adding another step to a routine.",
    sections: [
      {
        heading: "Doctor or ENT clinician",
        steps: [
          "Persistent nasal blockage.",
          "Chronic mouth breathing, loud snoring, waking gasping, or daytime sleepiness.",
          "Recurrent or unexplained facial swelling.",
          "Swelling accompanied by fever or significant pain.",
          "Symptoms that could relate to medication or an underlying medical condition.",
        ],
      },
      {
        heading: "Dermatologist or qualified clinician",
        steps: [
          "Persistent acne, scarring, unexplained skin changes, or recurrent swelling.",
          "Suspected allergic reactions or difficult pigmentation concerns.",
        ],
      },
      {
        heading: "Urgent help — do not wait",
        paragraphs: [
          "Seek emergency medical help for difficulty breathing or swallowing, sudden swelling of the lips, tongue, or throat, or rapidly worsening severe swelling. Facial swelling with vision changes, severe pain, high fever, or a very unwell feeling also needs urgent assessment. These are never a cue to adjust a routine — they are a cue to get help now.",
        ],
      },
    ],
    mistakes: [
      "Treating recurrent or unexplained swelling as a debloating project.",
      "Ignoring swelling with fever, significant pain, or vision changes.",
      "Waiting out breathing difficulty or sudden lip, tongue, or throat swelling.",
      "Assuming a persistent skin change or recurrent swelling will settle on its own.",
    ],
    bottomLine:
      "Recurrent, painful, or unexplained swelling goes to a clinician. Breathing difficulty or sudden swelling goes to emergency care. Neither goes to a routine.",
  },
  {
    slug: "daily-and-weekly-routine-debloat",
    title: "A Simple Daily and Weekly Routine",
    topic: "Debloat",
    blurb:
      "The debloat half of the daily routine: sleep, balanced meals, normal drinking, and a weekly pattern review.",
    readMins: 3,
    intro:
      "This routine is intentionally simple. You do not need a rigid hour-by-hour schedule, expensive devices, detoxes, or daily facial measurements. The debloat parts are ordinary health habits, done consistently.",
    sections: [
      {
        heading: "Morning",
        steps: [
          "Wake at a reasonably consistent time.",
          "Drink normally according to thirst.",
          "Cleanse and moisturise as needed; use sunscreen when appropriate.",
          "If mild under-eye puffiness is present, try a cool clean compress briefly.",
        ],
      },
      {
        heading: "Daytime",
        steps: [
          "Eat regular balanced meals.",
          "Drink fluids normally, increasing appropriately for heat and activity.",
          "Move your body in a way you can maintain.",
          "If swelling or digestive symptoms recur, note possible triggers.",
        ],
      },
      {
        heading: "Evening",
        steps: [
          "Keep sleep timing as consistent as practical.",
          "Reduce late caffeine if it interferes with sleep.",
          "Use gentle skincare and avoid adding several new products at once.",
          "Avoid extreme salt, water, or calorie manipulation for a photo.",
        ],
      },
      {
        heading: "Weekly",
        steps: [
          "Review sleep and symptom patterns.",
          "Check whether a new product or medicine coincided with swelling.",
          "Keep activity and meals sustainable.",
          "Avoid judging your face under different lighting each day.",
        ],
      },
    ],
    mistakes: [
      "Manipulating salt, water, or calories extremely before a photo.",
      "Adding several new skincare products at once.",
      "Judging your face under different lighting each day.",
      "Skipping the weekly pattern review and guessing at triggers instead.",
    ],
    bottomLine:
      "Consistent sleep, balanced meals, normal drinking, gentle skincare, one weekly review. Boring — and that is why it works.",
  },
  {
    slug: "frequently-asked-questions-debloat",
    title: "Frequently Asked Questions: Debloating",
    topic: "Debloat",
    blurb:
      "The debloat questions everyone asks — overnight fixes, water, salt, potassium, ice, and massage.",
    readMins: 3,
    intro:
      "Straight answers to the debloating questions that come up most. Every one of them has the same shape: a tempting shortcut, and a calmer truth.",
    sections: [
      {
        heading: "Can I debloat my face overnight?",
        paragraphs: [
          "Mild temporary puffiness may settle naturally with time, sleep, and normal fluid balance. No method can guarantee an overnight change. Avoid dehydration, diuretics, laxatives, or extreme dietary manipulation.",
        ],
      },
      {
        heading: "Should I stop drinking water to look sharper?",
        paragraphs: [
          "No. Dehydration is dangerous and is not genuine fat loss. Drink normally according to thirst and circumstances.",
        ],
      },
      {
        heading: "Should I cut out all salt?",
        paragraphs: [
          "No. Sodium is essential. Aim for a balanced intake and follow any specific medical advice you have received.",
        ],
      },
      {
        heading: "Do bananas or potassium supplements debloat the face?",
        paragraphs: [
          "No single food is a guaranteed debloating treatment. Foods containing potassium can be part of a balanced diet, but potassium supplements can be dangerous for some people.",
        ],
      },
      {
        heading: "Does ice permanently tighten skin?",
        paragraphs: [
          "No. A cool compress may temporarily soothe puffiness but does not permanently tighten skin or reshape bones. Do not place ice directly on skin.",
        ],
      },
      {
        heading: "Does facial massage melt fat?",
        paragraphs: [
          "No. Massage cannot selectively remove fat or remodel facial bones. Rough massage may irritate skin.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "No overnight guarantee, no water restriction, no salt elimination, no magic food, no ice, no fat-melting massage. Sleep and balance do the real work.",
  },
  {
    slug: "red-flags-debloat",
    title: "Red Flags: What Not to Do",
    topic: "Debloat",
    blurb:
      "The debloat red flags — dehydration, diuretics, detox products, and unprescribed medicines used for appearance.",
    readMins: 2,
    intro:
      "A short list with no exceptions. Everything on it is sold somewhere as a shortcut, and everything on it risks real harm for a temporary look.",
    sections: [
      {
        heading: "Do not",
        steps: [
          "Use diuretics, laxatives, or detox products for appearance.",
          "Dehydrate yourself before photos.",
          "Take potassium or other high-dose supplements as a debloating trick.",
          "Use prescription medicines without a proper prescription and monitoring.",
          "Ignore sudden swelling, pain, fever, or breathing difficulty.",
          "Trust anyone who guarantees a particular PSL score or a specific bone change.",
          "Assume pain means a method is working.",
          "Let online appearance labels determine your worth or dictate unsafe choices.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "If it dehydrates you, flushes you, or needs a prescription you do not have — it is a red flag, not a debloating method.",
  },
  {
    slug: "final-checklist-debloat",
    title: "Final Checklist: Debloating",
    topic: "Debloat",
    blurb:
      "The debloating checklist plus the overall rules — run through it before you call any routine done.",
    readMins: 2,
    intro:
      "A checklist is only useful if it is honest. Every box here is a claim you should be able to tick truthfully — and if you cannot tick one, that box is telling you what to fix.",
    sections: [
      {
        heading: "Debloating",
        steps: [
          "I distinguish temporary puffiness from body fat.",
          "I sleep regularly and eat balanced meals.",
          "I drink normally instead of dehydrating myself.",
          "I keep sodium intake balanced rather than eliminating salt.",
          "I do not use diuretics, laxatives, or detox products for appearance.",
          "I track recurring symptoms and possible triggers.",
          "I seek help for persistent, painful, sudden, or unexplained swelling.",
        ],
      },
      {
        heading: "Overall",
        steps: [
          "My routine is sustainable, affordable, and low-risk.",
          "I do not judge progress from inconsistent photos.",
          "I know when to ask a qualified professional.",
          "I remember that facial variation is normal and no online score defines me.",
        ],
      },
    ],
    mistakes: [],
    bottomLine:
      "Puffiness, not fat. Balance, not extremes. Patterns, not hourly checks. And no score defines your face.",
  },
];
