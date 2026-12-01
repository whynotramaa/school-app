export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = mulberry32(20840101);
export const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
export const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
export const chance = (p: number) => rand() < p;
export const normal = (mean: number, sd: number) => mean + sd * Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const phone = () => `98${int(10000000, 99999999)}`;

export function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export type Pair = readonly [string, string];

export const FEMALE: Pair[] = [
  ["Aarati", "आरती"], ["Anjali", "अञ्जली"], ["Binita", "बिनिता"], ["Bipana", "बिपना"], ["Chandani", "चाँदनी"], ["Deepa", "दीपा"],
  ["Dipika", "दिपिका"], ["Gita", "गीता"], ["Isha", "ईशा"], ["Jyoti", "ज्योति"], ["Kabita", "कविता"], ["Kriti", "कृति"],
  ["Laxmi", "लक्ष्मी"], ["Manisha", "मनिषा"], ["Nisha", "निशा"], ["Pooja", "पूजा"], ["Prerana", "प्रेरणा"], ["Rojina", "रोजिना"],
  ["Sabina", "सबिना"], ["Sarita", "सरिता"], ["Shreya", "श्रेया"], ["Sita", "सीता"], ["Sneha", "स्नेहा"], ["Sunita", "सुनिता"],
  ["Trishna", "तृष्णा"], ["Ujjwala", "उज्ज्वला"], ["Yashoda", "यशोदा"], ["Aastha", "आस्था"], ["Riya", "रिया"], ["Samikshya", "समीक्षा"],
];

export const MALE: Pair[] = [
  ["Aarav", "आरव"], ["Abhishek", "अभिषेक"], ["Anil", "अनिल"], ["Bibek", "विवेक"], ["Bishal", "विशाल"], ["Dipesh", "दिपेश"],
  ["Hari", "हरि"], ["Kiran", "किरण"], ["Kushal", "कुशल"], ["Manish", "मनिष"], ["Nabin", "नवीन"], ["Niraj", "निराज"],
  ["Prabin", "प्रविन"], ["Rajan", "राजन"], ["Roshan", "रोशन"], ["Sagar", "सागर"], ["Sandesh", "सन्देश"], ["Santosh", "सन्तोष"],
  ["Suman", "सुमन"], ["Suraj", "सुरज"], ["Sujan", "सुजन"], ["Utsav", "उत्सव"], ["Yogesh", "योगेश"], ["Aayush", "आयुष"],
  ["Bikash", "विकास"], ["Kamal", "कमल"], ["Prakash", "प्रकाश"], ["Rabin", "रविन"], ["Sushil", "सुशील"], ["Rohan", "रोहन"],
];

export const SURNAMES: Pair[] = [
  ["Shrestha", "श्रेष्ठ"], ["Sharma", "शर्मा"], ["Maharjan", "महर्जन"], ["Tamang", "तामाङ"], ["Gurung", "गुरुङ"], ["Thapa", "थापा"],
  ["Karki", "कार्की"], ["Adhikari", "अधिकारी"], ["Bhattarai", "भट्टराई"], ["Pradhan", "प्रधान"], ["Joshi", "जोशी"], ["Manandhar", "मानन्धर"],
  ["Dangol", "डंगोल"], ["Rai", "राई"], ["Limbu", "लिम्बु"], ["Basnet", "बस्नेत"], ["Pandey", "पाण्डे"], ["Khadka", "खड्का"],
  ["Poudel", "पौडेल"], ["Koirala", "कोइराला"], ["Acharya", "आचार्य"], ["Regmi", "रेग्मी"], ["Bajracharya", "बज्राचार्य"], ["Malla", "मल्ल"], ["Shakya", "शाक्य"],
];

export const surnameOf = (en: string) => SURNAMES.find((x) => x[0] === en)!;

export const LOCALITIES = ["Jawalakhel", "Pulchowk", "Kupondol", "Ekantakuna", "Lagankhel", "Satdobato", "Gwarko", "Imadol", "Bhaisepati", "Sanepa", "Harisiddhi", "Kusunti", "Thapathali", "Baneshwor", "Koteshwor"];
export const OCCUPATIONS = ["Businessperson", "Engineer", "Doctor", "Teacher", "Bank officer", "Government officer", "Shopkeeper", "Accountant", "Contractor", "Journalist", "Homemaker", "Lawyer", "Pharmacist", "Hotelier"];
export const BLOOD = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+"];

export type Plan = { keys: string[]; periods: number; group?: string };

export const SUBJECTS: Record<string, [name: string, theory: number, practical: number, credit: number]> = {
  ENG: ["English", 100, 0, 4], NEP: ["Nepali", 100, 0, 4], MAT: ["Mathematics", 100, 0, 4], SCI: ["Science", 75, 25, 4],
  SOC: ["Social Studies", 100, 0, 3], COM: ["Computer", 50, 50, 2], MOR: ["Moral Education", 50, 0, 2], HPE: ["Health and Physical Education", 50, 50, 2],
  DRW: ["Drawing", 50, 50, 2], RHY: ["Rhymes and Stories", 50, 0, 2], GKN: ["General Knowledge", 50, 0, 2],
  OPM: ["Optional Mathematics", 100, 0, 4], CSC: ["Computer Science", 50, 50, 3],
  CEN: ["Compulsory English", 75, 25, 4], CNP: ["Compulsory Nepali", 75, 25, 3], SSL: ["Social Studies and Life Skills", 75, 25, 3],
  PHY: ["Physics", 75, 25, 5], CHE: ["Chemistry", 75, 25, 5], BIO: ["Biology", 75, 25, 5], MAT2: ["Mathematics (+2)", 75, 25, 5], CSC2: ["Computer Science (+2)", 75, 25, 5],
  ACC: ["Accountancy", 75, 25, 5], ECO: ["Economics", 75, 25, 5], BUS: ["Business Studies", 75, 25, 5], BMA: ["Business Mathematics", 75, 25, 5], HOM: ["Hotel Management", 75, 25, 5],
};

const one = (key: string, periods: number): Plan => ({ keys: [key], periods });

export const PLANS: Record<"pre" | "primary" | "secondary" | "science" | "management", Plan[]> = {
  pre: [one("ENG", 9), one("NEP", 8), one("MAT", 9), one("DRW", 6), one("RHY", 5), one("GKN", 5)],
  primary: [one("ENG", 7), one("NEP", 6), one("MAT", 7), one("SCI", 6), one("SOC", 5), one("COM", 3), one("MOR", 2), one("HPE", 3), one("DRW", 3)],
  secondary: [one("ENG", 7), one("NEP", 6), one("MAT", 7), one("SCI", 8), one("SOC", 6), { keys: ["OPM", "CSC"], periods: 5, group: "optional" }, one("HPE", 3)],
  science: [one("CEN", 7), one("CNP", 5), one("PHY", 8), one("CHE", 8), { keys: ["BIO", "MAT2", "CSC2"], periods: 9, group: "science-elective" }, one("SSL", 5)],
  management: [one("CEN", 7), one("CNP", 5), one("ACC", 8), one("ECO", 8), { keys: ["BUS", "BMA", "HOM"], periods: 9, group: "management-elective" }, one("SSL", 5)],
};

export const POOL_SIZES: Record<string, number> = {
  pre: 6, english: 7, nepali: 5, maths: 6, science: 6, social: 5, computer: 3, pe: 2, arts: 3,
  physics: 2, chem: 2, bio: 1, acc: 2, eco: 1, business: 2, hosp: 1,
};

export const POOL_OF: Record<string, string> = {
  ENG: "english", CEN: "english", NEP: "nepali", CNP: "nepali", MAT: "maths", OPM: "maths", MAT2: "maths", BMA: "maths",
  SCI: "science", SOC: "social", SSL: "social", COM: "computer", CSC: "computer", CSC2: "computer", HPE: "pe", MOR: "arts", DRW: "arts",
  PHY: "physics", CHE: "chem", BIO: "bio", ACC: "acc", ECO: "eco", BUS: "business", HOM: "hosp",
};

export const POOL_TITLE: Record<string, string> = {
  pre: "Pre-primary Teacher", english: "English Teacher", nepali: "Nepali Teacher", maths: "Mathematics Teacher", science: "Science Teacher",
  social: "Social Studies Teacher", computer: "Computer Teacher", pe: "Physical Education Teacher", arts: "Art and Moral Education Teacher",
  physics: "Physics Lecturer", chem: "Chemistry Lecturer", bio: "Biology Lecturer", acc: "Accountancy Lecturer", eco: "Economics Lecturer",
  business: "Business Studies Lecturer", hosp: "Hotel Management Lecturer",
};

export const SUPPORT_STAFF = [
  "Accounts Assistant", "Receptionist", "Librarian", "School Nurse", "Lab Assistant", "Lab Assistant", "IT Officer", "Admission Officer", "Counsellor", "Office Assistant",
];

export const GRADE_SIZES = [28, 30, 30, 34, 35, 35, 36, 36, 36, 36, 34, 34, 34];

export type RouteSeed = { name: string; fee: number; bus: [number: string, plate: string, driver: string]; stops: [name: string, lat: number, lng: number][] };

export const ROUTES: RouteSeed[] = [
  { name: "Route 1, Gwarko and Satdobato", fee: 300000, bus: ["Bus 1", "Ba 2 Kha 4471", "Ram Bahadur Tamang"], stops: [["Gwarko Chowk", 27.6678, 85.3367], ["Satdobato Chowk", 27.6586, 85.3249], ["Lagankhel Bus Park", 27.6667, 85.3225], ["Jawalakhel Chowk", 27.6733, 85.3141]] },
  { name: "Route 2, Koteshwor and Baneshwor", fee: 360000, bus: ["Bus 2", "Ba 3 Kha 2208", "Shyam Kumar Rai"], stops: [["Koteshwor Chowk", 27.6788, 85.3496], ["Tinkune", 27.6861, 85.3479], ["New Baneshwor", 27.6914, 85.3426], ["Maitighar Mandala", 27.6945, 85.3224], ["Pulchowk Campus", 27.6785, 85.3175]] },
  { name: "Route 3, Kalanki and Kalimati", fee: 380000, bus: ["Bus 3", "Ba 1 Cha 9086", "Bishnu Prasad Gurung"], stops: [["Kalanki Chowk", 27.6934, 85.2812], ["Balkhu", 27.6858, 85.2992], ["Kuleshwor", 27.6928, 85.3028], ["Tripureshwor", 27.6951, 85.3131], ["Kupondol", 27.6849, 85.318]] },
  { name: "Route 4, Imadol and Harisiddhi", fee: 320000, bus: ["Bus 4", "Ba 2 Cha 3317", "Dil Bahadur Thapa"], stops: [["Harisiddhi", 27.6488, 85.3411], ["Imadol Chowk", 27.658, 85.3438], ["Gwarko Ring Road", 27.6659, 85.3352], ["Manbhawan", 27.67, 85.324]] },
  { name: "Route 5, Bhaisepati and Ekantakuna", fee: 340000, bus: ["Bus 5", "Ba 1 Kha 7752", "Mohan Lal Shrestha"], stops: [["Bhaisepati", 27.6419, 85.3054], ["Sainbu", 27.6501, 85.3148], ["Kusunti", 27.6585, 85.3149], ["Ekantakuna", 27.6632, 85.3118]] },
];

export const HOUSES: [string, string][] = [["Everest", "#e5484d"], ["Annapurna", "#349dff"], ["Langtang", "#30a46c"], ["Dhaulagiri", "#f5d90a"]];

export const HOMEWORK: Record<string, [string, string]> = {
  ENG: ["Reading comprehension", "Read the passage on page 42 and answer the questions in your notebook."],
  NEP: ["Nepali essay", "Write an essay of about 150 words on a festival celebrated in your family."],
  MAT: ["Practice set", "Complete the exercise from the textbook. Show every step."],
  SCI: ["Draw and label", "Draw the diagram from the lesson and label all parts neatly."],
  SOC: ["Map work", "Mark the main rivers and mountain ranges of Nepal on the outline map."],
  COM: ["Typing practice", "Practise the home row keys for 15 minutes each day."],
  PHY: ["Numerical problems", "Solve the numerical problems at the end of the chapter."],
  CHE: ["Balancing equations", "Balance the ten equations on the worksheet."],
  BIO: ["Lab report", "Write up the observations from this week's practical."],
  ACC: ["Journal entries", "Record the transactions in the journal and post to the ledger."],
  ECO: ["Case study", "Read the case study and answer the three questions."],
  DRW: ["Colour work", "Finish the colouring sheet using only pencil colours."],
  RHY: ["Rhyme practice", "Practise the new rhyme with a family member."],
};

export const DIARY = [
  "Revision for the first terminal exam starts next week. Please check the syllabus list in the diary.",
  "Please send a clean uniform and a water bottle every day.",
  "Library period on Thursday. Students should bring their library card.",
  "Inter-house quiz auditions will be held after lunch on Wednesday.",
  "Parents are requested to sign the progress sheet and return it on Sunday.",
  "Art supplies are needed for Friday. Please check the list sent earlier.",
];

export const VISIT_PURPOSES: [string, string][] = [
  ["Admission enquiry", "Admission officer"], ["Parent meeting", "Class teacher"], ["Fee query", "Accountant"], ["Vendor delivery", "Front office"],
  ["Interview", "Principal"], ["Book supplier", "Librarian"], ["Uniform measurement", "Front office"], ["Inspection visit", "Principal"],
];

export const COMPLAINTS: [string, string][] = [
  ["Headache", "Rested for 20 minutes and gave water."], ["Stomach ache", "Warm water and rest. Guardian informed."], ["Minor cut on knee", "Cleaned and bandaged."],
  ["Fever", "Temperature checked at 100.4 F. Guardian called."], ["Nose bleed", "Cold compress and rest."], ["Sprained ankle", "Ice pack and bandage."], ["Dizziness", "Rest and glucose water."],
];

export const GATE_REASONS = ["Doctor appointment", "Family function", "Not feeling well", "Passport interview", "Dental check-up"];
export const RELATIONS_PICKUP = ["Father", "Mother", "Uncle", "Grandfather"];
