/**
 * HKDSE Paper 4 Part A — group discussion topic bank.
 * Pure data (no imports) so it can be shared by the app and the tsx seed script.
 */

export type Difficulty = "easy" | "medium" | "hard";

export interface TopicSeed {
  code: string;
  title: string;
  prompt: string;
  bulletPoints: string[];
  category: string;
  difficulty: Difficulty;
  /** short noun phrases spliced into the simulated discussion */
  keywords: string[];
}

export const TOPICS: TopicSeed[] = [
  {
    code: "DSE-EDU-014",
    title: "Reducing student stress",
    prompt:
      "Your school is looking at ways to reduce student stress. Discuss some measures the school could take.",
    bulletPoints: [
      "reducing the amount of homework",
      "offering counselling and well-being lessons",
      "rescheduling tests and exams",
      "promoting sports and clubs",
    ],
    category: "Education",
    difficulty: "easy",
    keywords: ["homework load", "counselling support", "exam pressure", "after-school clubs", "sleep and rest"],
  },
  {
    code: "DSE-TECH-021",
    title: "Social media and teenagers",
    prompt:
      "Some people say social media does more harm than good for teenagers. Discuss this view.",
    bulletPoints: [
      "effects on mental health",
      "spreading of misinformation",
      "staying connected with friends",
      "opportunities for learning",
    ],
    category: "Technology",
    difficulty: "medium",
    keywords: ["mental health", "fake news", "online friendships", "screen time", "cyberbullying"],
  },
  {
    code: "DSE-ENV-009",
    title: "Cutting plastic waste in Hong Kong",
    prompt:
      "Hong Kong wants to cut down on single-use plastic. Discuss how the community could achieve this.",
    bulletPoints: [
      "charging for plastic bags and containers",
      "improving recycling facilities",
      "encouraging reusable products",
      "educating the public",
    ],
    category: "Environment",
    difficulty: "medium",
    keywords: ["single-use plastic", "recycling bins", "reusable bottles", "public education", "government policy"],
  },
  {
    code: "DSE-SOC-033",
    title: "Volunteering for young people",
    prompt:
      "Your school is encouraging students to do more volunteer work. Discuss the benefits and challenges.",
    bulletPoints: [
      "developing empathy and skills",
      "time pressure from studies",
      "helping the local community",
      "building a strong CV",
    ],
    category: "Society",
    difficulty: "easy",
    keywords: ["community service", "soft skills", "time management", "social responsibility", "the elderly"],
  },
  {
    code: "DSE-HEALTH-017",
    title: "Healthy eating at school",
    prompt:
      "Discuss what your school could do to encourage students to eat more healthily.",
    bulletPoints: [
      "improving the tuck shop menu",
      "nutrition education",
      "banning sugary drinks",
      "growing a school garden",
    ],
    category: "Health",
    difficulty: "easy",
    keywords: ["balanced diet", "sugary drinks", "tuck shop", "nutrition labels", "fast food"],
  },
  {
    code: "DSE-TECH-028",
    title: "AI in the classroom",
    prompt:
      "Schools are starting to use AI tools for learning. Discuss whether this is a positive development.",
    bulletPoints: [
      "personalised practice and feedback",
      "risk of over-reliance",
      "fairness and access",
      "the role of teachers",
    ],
    category: "Technology",
    difficulty: "hard",
    keywords: ["personalised learning", "over-reliance", "academic honesty", "teacher's role", "digital divide"],
  },
  {
    code: "DSE-CUL-005",
    title: "Preserving local culture",
    prompt:
      "Discuss how young people in Hong Kong can help preserve local culture and traditions.",
    bulletPoints: [
      "supporting traditional festivals",
      "learning Cantonese opera and crafts",
      "promoting local food",
      "using social media to share heritage",
    ],
    category: "Culture",
    difficulty: "medium",
    keywords: ["traditional festivals", "local heritage", "Cantonese culture", "street food", "intangible heritage"],
  },
  {
    code: "DSE-SOC-041",
    title: "Part-time jobs for students",
    prompt:
      "Some students take part-time jobs while studying. Discuss whether this is a good idea.",
    bulletPoints: [
      "earning money and independence",
      "work experience",
      "impact on schoolwork",
      "time and energy",
    ],
    category: "Society",
    difficulty: "medium",
    keywords: ["work experience", "financial independence", "study-life balance", "responsibility", "time management"],
  },
  {
    code: "DSE-ENV-019",
    title: "Greening the city",
    prompt:
      "Discuss what could be done to make Hong Kong a greener and more liveable city.",
    bulletPoints: [
      "creating more parks and green roofs",
      "improving public transport",
      "reducing air pollution",
      "protecting country parks",
    ],
    category: "Environment",
    difficulty: "hard",
    keywords: ["green spaces", "public transport", "air pollution", "country parks", "urban planning"],
  },
  {
    code: "DSE-EDU-026",
    title: "Should schools set no-phone rules?",
    prompt:
      "Your school is considering a ban on mobile phones during school hours. Discuss this proposal.",
    bulletPoints: [
      "fewer distractions in class",
      "emergencies and contacting parents",
      "phones as learning tools",
      "enforcing the rule fairly",
    ],
    category: "Education",
    difficulty: "medium",
    keywords: ["classroom distraction", "learning apps", "emergency contact", "self-discipline", "enforcement"],
  },
];
