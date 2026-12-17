// "تطوّر أكتر": optional extra material shown as the last tab of a session (never part of the course score).
export type MoreWord = { word: string; ar: string; example: string };
export type MoreQuestion = { q: string; options: string[]; answer: number };
export type MoreLink = { title: string; note: string; url: string };
export type MoreContent = { words: MoreWord[]; questions: MoreQuestion[]; reading?: { title: string; text: string; highlight: string[] }; links: MoreLink[] };

const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export const MORE: Record<string, MoreContent> = {
  'l3-s1': {
    words: [
      { word: 'Getaway', ar: 'إجازة قصيرة للهروب من الروتين', example: 'We had a lovely weekend getaway by the sea.' },
      { word: 'Sightseeing', ar: 'زيارة المعالم السياحية', example: 'We went sightseeing in Cairo on Friday.' },
      { word: 'Itinerary', ar: 'جدول الرحلة', example: 'Our itinerary is full on Saturday.' },
      { word: 'Check out', ar: 'يغادر الفندق ويسلّم الغرفة', example: 'We checked out at 11 a.m.' },
      { word: 'Pack', ar: 'يجهّز الشنطة', example: 'I packed a small bag for two days.' },
      { word: 'Souvenir', ar: 'تذكار من السفر', example: 'I bought a small souvenir for my mother.' },
      { word: 'Rent', ar: 'يستأجر', example: 'We rented a car for the weekend.' },
      { word: 'Spend (time)', ar: 'يقضي (وقت)', example: 'I spent the whole weekend with my family.' },
    ],
    reading: {
      title: 'A short getaway',
      text: 'Last weekend, my family and I took a short getaway to Alexandria. We booked a small hotel near the sea and rented a car. On Friday we went sightseeing and bought a souvenir for each of our friends. We checked out on Saturday evening and drove home. I spent the whole trip without checking my phone.',
      highlight: ['getaway', 'booked', 'rented', 'sightseeing', 'souvenir', 'checked out', 'spent'],
    },
    questions: [
      { q: 'Yesterday I ___ a movie.', options: ['watched', 'watch', 'watching', 'watcht'], answer: 0 },
      { q: 'Last weekend we ___ to Alexandria.', options: ['go', 'goed', 'went', 'gone'], answer: 2 },
      { q: 'I ___ my phone at the hotel.', options: ['forgetted', 'forgot', 'forget', 'forgets'], answer: 1 },
      { q: 'She ___ breakfast this morning.', options: ["didn't eat", "didn't ate", 'not eat', "doesn't ate"], answer: 0 },
      { q: '___ you enjoy the trip?', options: ['Do', 'Does', 'Did', 'Were'], answer: 2 },
      { q: 'We ___ of the hotel at 11 a.m. and left.', options: ['checked in', 'checked out', 'check outed', 'checking out'], answer: 1 },
      { q: 'A small gift you buy to remember a trip is a ___.', options: ['itinerary', 'getaway', 'souvenir', 'sightseeing'], answer: 2 },
      { q: 'The plan with the places and times of a trip is the ___.', options: ['itinerary', 'souvenir', 'getaway', 'suitcase'], answer: 0 },
      { q: 'He ___ a car for two days.', options: ['rent', 'rented', 'renting', 'rents'], answer: 1 },
      { q: "They didn't ___ early on Sunday.", options: ['woke', 'wakes', 'wake', 'waking'], answer: 2 },
    ],
    links: [
      { title: 'BBC Learning English – 6 Minute English', note: 'حوارات قصيرة (6 دقايق) بنص مكتوب وكلمات مشروحة', url: 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english' },
      { title: 'Slow English Podcast (YouTube)', note: 'حلقات بإنجليزي بطيء وواضح عن مواضيع يومية', url: 'https://www.youtube.com/@slowenglishpodcast1-c5n/videos' },
      { title: 'ابحث: Past simple story weekend', note: 'فيديوهات على الماضي البسيط مع قصة عن الويكند', url: yt('past simple story my weekend English listening') },
      { title: 'ابحث: Travel vocabulary conversation', note: 'حوارات سفر وفنادق بسرعة هادية', url: yt('English conversation hotel travel slow beginner') },
      { title: 'ابحث: What did you do last weekend', note: 'ناس بتحكي أسبوعها بالماضي البسيط', url: yt('what did you do last weekend English conversation') },
    ],
  },
};
