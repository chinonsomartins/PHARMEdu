import type { ActionRule } from "../extractActions";

/**
 * Rule set for scenario headache-001. Patterns run on lower-cased text inside
 * learner questions only. All wording here is a baseline and is unreviewed:
 * the clinical reviewer should confirm which phrasings count for each action.
 */
export const headacheRules: ActionRule[] = [
  {
    actionId: "ask_onset",
    patterns: [
      /\b(when|how)\b[^?]*?\b(did|does|do|has|have|was|were)\s+(it|this|that|the\s+(headache|pain|symptoms?)|this\s+(headache|pain)|your\s+(headache|pain))\s+(first\s+|actually\s+|all\s+)?(start|begin|come\s+on|appear|develop)/,
      /\bwhen\s+did\s+you\s+(first\s+)?(notice|get|feel|develop)\b/,
      /\bwhat\s+were\s+you\s+doing\s+when\b/,
      /\bonset\b/,
    ],
  },
  {
    actionId: "ask_duration",
    patterns: [
      /\bhow\s+long\b(?!\s+(have|has|had|did|do|are|were)\s+you\s+(been\s+)?(taking|on|using|used|taken)\b)/,
      /\bhow\s+many\s+(minutes|hours|days|weeks)\b/,
      /\bsince\s+when\b/,
    ],
  },
  {
    actionId: "ask_severity",
    patterns: [
      /\bhow\s+(bad|severe|painful|strong|intense|sore)\b/,
      /\bout\s+of\s+(10|ten)\b/,
      /\bscale\b/,
      /\b(rate|score)\s+(the|your|it)\b/,
      /\bpain\s+(score|level|rating)\b/,
      /\bhow\s+much\s+(does\s+it\s+hurt|pain)\b/,
    ],
  },
  {
    actionId: "ask_location",
    patterns: [
      /\bwhere\b[^?]*\b(pain|hurt|hurts|hurting|ache|aching|headache|located|sore)\b/,
      /\bwhere\s+(exactly|abouts|is\s+it)\b/,
      /\bwhereabouts\b/,
      /\bwhich\s+(part|side|area)\b/,
      /\b(one|both)\s+sides?\b/,
      /\b(is|does|are)\s+(it|the\s+pain|the\s+headache|they)\b[^?]*\b(front|back|top|side|sides|temples?|forehead)\b/,
    ],
    ambiguousPatterns: [/\b(hurt|hurts|pain|ache|aches)\s+(\w+\s+)?anywhere\b/],
  },
  {
    actionId: "ask_character",
    patterns: [
      /\b(what|how)\b[^?]*\b(feel|feels|feeling)\s+like\b/,
      /\bdescribe\b[^?]*\b(pain|headache|it)\b/,
      /\bhow\s+would\s+you\s+describe\b/,
      /\bwhat\s+(kind|type|sort)\s+of\s+(pain|headache)\b/,
      /\b(throbbing|stabbing|pulsing|pulsating|squeezing|sharp|dull|burning|crushing|achy|aching)\b/,
      /(?<!blood\s)\bpressure\b/,
    ],
  },
  {
    actionId: "ask_associated_symptoms",
    patterns: [
      /\b(any|other|more|associated|accompanying|further)\s+(other\s+)?(symptoms?|problems?|complaints?)\b/,
      /\b(nausea|nauseous|nauseated|vomit\w*|being\s+sick|been\s+sick|feel\s+sick|feeling\s+sick)\b/,
      /\b(light\s+sensitiv\w*|sensitiv\w*\s+to\s+(light|sound|noise|bright)|photophobia|phonophobia|bright\s+lights?|aura)\b/,
    ],
    ambiguousPatterns: [
      /\b(hurt|hurts|pain|ache|aches)\s+(\w+\s+)?anywhere\b/,
      /\banything\s+else\b/,
      /\b(dizz\w+|lightheaded|light-headed)\b/,
    ],
  },
  {
    actionId: "ask_progression",
    patterns: [
      /\b(get|gets|getting|got|gotten|become|becoming|became)\s+(any\s+|a\s+bit\s+|much\s+|slightly\s+)?(better|worse|stronger|weaker|more\s+(severe|intense|painful))\b/,
      /\b(improv\w+|worsen\w*|eas(e|ed|ing|es)|settl(e|ed|ing|es))\b/,
      /\b(changed|changing|same)\s+(at\s+all\s+)?since\b/,
      /\bhas\s+it\s+changed\b/,
      /\bstaying\s+the\s+same\b/,
    ],
  },
  {
    actionId: "ask_current_medication",
    patterns: [
      /(?<!allergic\s+to\s)(?<!allergy\s+to\s)\b(any|other|regular|prescri\w+|current)\s+(other\s+)?(medicines?|medications?|meds?|tablets?|pills?|drugs?|painkillers?|analgesics?|treatments?)\b/,
      /\b(taking|taken|take|took|using|used|on|tried)\s+(any|anything|something|nothing|paracetamol|ibuprofen|aspirin|codeine)\b/,
      /\banything\b[^?]*\b(for|to\s+help\s+with|to\s+ease)\s+(it|the\s+pain|the\s+headache|this)\b/,
      /\bwhat\s+(medicines?|medications?|meds|tablets?|pills?|drugs?)\b/,
      /\b(over[-\s]the[-\s]counter|otc|supplements?|herbal|vitamins?)\b/,
    ],
  },
  {
    actionId: "ask_allergies",
    patterns: [
      /\ballerg(y|ies|ic|en|ens)\b/,
      /\bsensitiv\w*\s+to\s+(any\s+)?(medic\w+|drugs?|tablets?|antibiotics?|penicillin|aspirin|ibuprofen)\b/,
      /\b(bad|adverse|unusual)\s+reactions?\s+to\b/,
    ],
    ambiguousPatterns: [/\breactions?\b/],
  },
  {
    actionId: "ask_past_headaches",
    patterns: [
      /\b(?:had|get|got|suffer\w*|experienc\w+)\s+(?:this|that|it|these|those|one|similar|(?:a\s+|an\s+|this\s+|that\s+|these\s+|such\s+)?(?:headaches?|migraines?|episodes?))\b[^?]*\b(?:before|previously|in\s+the\s+past)\b/,
      /\bever\s+(had|have|get|got|suffer\w*|experienc\w+)\b[^?]*\b(headaches?|migraines?|this|like\s+(this|it))\b/,
      /\bhappen(ed)?\s+before\b/,
      /\b(is|was)\s+this\b[^?]*\b(first\s+time|usual|normal|typical|unusual|new|different)\b/,
      /\b(often|usually|regularly|normally|frequently)\s+(get|have|suffer\w*)\s+(headaches?|migraines?)\b/,
      /\bhistory\s+of\s+(headaches?|migraines?)\b/,
      /\b(previous|past|prior)\s+(headaches?|migraines?|episodes?)\b/,
    ],
  },
  {
    actionId: "ask_sudden_severe_onset",
    patterns: [
      /\b(sudden|suddenly|abrupt|abruptly|instant|instantly|out\s+of\s+the\s+blue|all\s+at\s+once|all\s+of\s+a\s+sudden|thunderclap)\b/,
      /\bworst\b[^?]*\b(headache|pain)\b/,
      /\b(headache|pain)\b[^?]*\bworst\b/,
      /\bcame\s+on\s+(very\s+|really\s+)?(quickly|fast|rapidly)\b/,
      /\b(peak|peaked|reach\w*\s+(its\s+)?(worst|peak))\b/,
      /\bwithin\s+(seconds|minutes)\b/,
    ],
  },
  {
    actionId: "ask_neck_stiffness_fever",
    patterns: [
      /\bneck\b[^?]*\b(stiff\w*|sore|pain\w*|hurt\w*|ache\w*|move|movement|tight)\b/,
      /\b(stiff\w*|sore|tight)\b[^?]*\bneck\b/,
      /\b(fever\w*|temperature|chills?|shivery|shivering|rigors?|sweats?|sweating|rash(es)?|hot\s+and\s+cold)\b/,
      /\bfeel(ing)?\s+(hot|feverish|cold\s+and\s+shivery)\b/,
    ],
  },
  {
    actionId: "ask_neurological_symptoms",
    patterns: [
      /\b(vision|eyesight|blurr\w+|double\s+vision|visual\s+(disturbance|problems?|changes?)|seeing\s+(double|spots|flashing|stars|things)|see\s+(clearly|properly|double))\b/,
      /\b(weak(ness)?|numb(ness)?|tingl\w+|pins\s+and\s+needles|paraly\w+|droop\w*|slurr\w+|speech|confus\w+|disorient\w+|drows\w+|faint\w*|blackout|black\w*\s+out|passed\s+out|seizures?|convulsions?)\b/,
      /\b(difficulty|trouble)\s+(speaking|talking|finding\s+words)\b/,
      /\b(balance|coordination|unsteady|clumsy|stumbl\w+)\b/,
    ],
    ambiguousPatterns: [/\b(dizz\w+|lightheaded|light-headed)\b/],
  },
  {
    actionId: "ask_head_injury",
    patterns: [
      /\b(hit|bang(ed)?|bump(ed)?|knock(ed)?|whack(ed)?|injur(ed|y))\b[^?]*\bhead\b/,
      /\bhead\b[^?]*\b(injury|injured|knock|bump|blow|trauma|accident|fall|fell|hit)\b/,
      /\b(any|a|recent|had\s+a)\s+(recent\s+)?(falls?|injur(y|ies)|accidents?|knocks?|bumps?|blows?)\b/,
    ],
  },
];
