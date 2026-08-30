const CATEGORIES = {
  "kenya-trivia": {
    name: "Kenya Trivia",
    icon: "🇰🇪",
    color: "#c1453a",
    questions: [
      { question: "What is the highest mountain in Kenya?", answers: ["Mt. Kenya", "Mt. Kilimanjaro", "Mt. Elgon", "Aberdare Range"], correct: 0 },
      { question: "Which lake borders Kenya, Uganda, and Tanzania?", answers: ["Lake Victoria", "Lake Turkana", "Lake Naivasha", "Lake Nakuru"], correct: 0 },
      { question: "In which year did Kenya gain independence?", answers: ["1963", "1960", "1965", "1970"], correct: 0 },
      { question: "What is the currency of Kenya?", answers: ["Kenyan Shilling", "Kenyan Pound", "Kenyan Dollar", "Kenyan Rand"], correct: 0 },
      { question: "Which Kenyan runner holds the men's marathon world record (set in 2023)?", answers: ["Kelvin Kiptum", "Eliud Kipchoge", "David Rudisha", "Wilson Kipsang"], correct: 0 },
      { question: "What is the name of Kenya's parliament building?", answers: ["Parliament House", "Harambee House", "State House", "City Hall"], correct: 0 },
      { question: "Which national park is closest to Nairobi's city centre?", answers: ["Nairobi National Park", "Amboseli National Park", "Tsavo National Park", "Maasai Mara"], correct: 0 },
      { question: "What does \"Harambee\" mean?", answers: ["Pulling together", "Welcome", "Peace", "Freedom"], correct: 0 },
      { question: "Which county is known as the \"Home of Champions\"?", answers: ["Nandi County", "Kericho County", "Uasin Gishu County", "Bomet County"], correct: 0 },
      { question: "What is M-Pesa?", answers: ["A mobile money transfer service by Safaricom", "A national ID system", "A public transport app", "A government tax portal"], correct: 0 }
    ]
  },
  "technology": {
    name: "Technology",
    icon: "💻",
    color: "#e8a33d",
    questions: [
      { question: "Who is known as the father of the World Wide Web?", answers: ["Tim Berners-Lee", "Steve Jobs", "Bill Gates", "Alan Turing"], correct: 0 },
      { question: "What does \"CPU\" stand for?", answers: ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unload"], correct: 0 },
      { question: "Which company developed the Android operating system?", answers: ["Google", "Apple", "Microsoft", "Samsung"], correct: 0 },
      { question: "What does \"HTML\" stand for?", answers: ["HyperText Markup Language", "HighTech Modern Language", "HyperTransfer Markup Log", "Home Tool Markup Language"], correct: 0 },
      { question: "What year was the first iPhone released?", answers: ["2007", "2005", "2009", "2010"], correct: 0 },
      { question: "Which programming language mainly powers interactivity in web browsers?", answers: ["JavaScript", "Python", "C++", "Ruby"], correct: 0 },
      { question: "What does \"AI\" stand for?", answers: ["Artificial Intelligence", "Automated Interface", "Applied Informatics", "Advanced Integration"], correct: 0 },
      { question: "Which company created the GPT family of AI models?", answers: ["OpenAI", "Google", "Meta", "Anthropic"], correct: 0 },
      { question: "What does \"URL\" stand for?", answers: ["Uniform Resource Locator", "Universal Reference Link", "User Response Log", "Unified Resource List"], correct: 0 },
      { question: "Which short-form video platform originated in China?", answers: ["TikTok", "Instagram", "Snapchat", "Twitter/X"], correct: 0 }
    ]
  },
  "sports": {
    name: "Sports",
    icon: "⚽",
    color: "#3fa34d",
    questions: [
      { question: "How many players are on a football (soccer) team on the field at once?", answers: ["11", "10", "9", "12"], correct: 0 },
      { question: "In which country were the 2016 Summer Olympics held?", answers: ["Brazil", "China", "United Kingdom", "Japan"], correct: 0 },
      { question: "Which sport is often called the \"king of sports\" globally?", answers: ["Football (Soccer)", "Basketball", "Cricket", "Tennis"], correct: 0 },
      { question: "How many rings are on the Olympic flag?", answers: ["5", "4", "6", "7"], correct: 0 },
      { question: "Which country has won the most FIFA World Cups?", answers: ["Brazil", "Germany", "Italy", "Argentina"], correct: 0 },
      { question: "In tennis, what is a score of zero called?", answers: ["Love", "Nil", "Zero", "Duck"], correct: 0 },
      { question: "Which Kenyan athlete is famous for dominating the 800m middle-distance event?", answers: ["David Rudisha", "Usain Bolt", "Mo Farah", "Haile Gebrselassie"], correct: 0 },
      { question: "How many players are on a basketball team on the court at once, per side?", answers: ["5", "6", "7", "4"], correct: 0 },
      { question: "What is the maximum possible score in ten-pin bowling?", answers: ["300", "200", "250", "350"], correct: 0 },
      { question: "Which country hosted the first modern Olympic Games in 1896?", answers: ["Greece", "France", "USA", "United Kingdom"], correct: 0 }
    ]
  }
};

const DIFFICULTY = {
  easy:   { label: "Easy",   time: 20, mult: 1,   desc: "20 seconds per question" },
  medium: { label: "Medium", time: 15, mult: 1.5, desc: "15 seconds per question" },
  hard:   { label: "Hard",   time: 10, mult: 2,   desc: "10 seconds per question" }
};
