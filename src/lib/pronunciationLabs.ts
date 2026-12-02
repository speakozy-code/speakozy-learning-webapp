/**
 * Pronunciation Labs — one per level, from the Speakozy "Pronunciation Lab" decks (Drive, Dec 2026).
 * The content is English teaching material and is rendered LTR.
 * item: [word or phrase, IPA (may be empty), label]
 */
export interface LabRule { title: string; sounds: string; points: string[]; tip: string; items: [string, string, string][] }
export interface LabQuestion { q: string; options: string[]; answer: number }
export interface PronunciationLab {
  n: number; level: string; cefr: string; title: string; intro: string;
  warmUp: string[]; rules: LabRule[]; practice: LabQuestion[]; readAloud: string[];
  discuss: string[]; game: { title: string; steps: string[] }; homework: string[];
}

const q = (question: string, options: string[], answer: number): LabQuestion => ({ q: question, options, answer });

export const PRONUNCIATION_LABS: PronunciationLab[] = [
  {
    n: 1, level: 'E1', cefr: 'A1', title: 'Sounds & Letters',
    intro: 'Learn how English letters and sounds work, and say short and long vowels, and /p/ and /b/ clearly.',
    warmUp: ['How do you say your name in English? Spell it letter by letter.', 'Which English words are difficult for you to say? Say one now.'],
    rules: [
      { title: 'Letters ≠ Sounds', sounds: '26 letters, 44 sounds', points: ['English has 26 letters but about 44 sounds.', 'One letter can have different sounds: a in cat, car, cake.', 'Some letters are silent: k in knife, b in comb.'], tip: 'Listen first. Do not read English like it is spelled.', items: [['cat', '/kæt/', ''], ['phone', '/fəʊn/', ''], ['knife', '/naɪf/', ''], ['night', '/naɪt/', ''], ['one', '/wʌn/', ''], ['eight', '/eɪt/', '']] },
      { title: 'Vowels & Consonants', sounds: '/æ/ /e/ /ɪ/ /ɒ/ /ʌ/', points: ['Vowel sounds: air comes out freely (a, e, i, o, u sounds).', 'Consonant sounds: the air is blocked or squeezed.', 'Every English syllable needs a vowel sound.'], tip: 'Hold your hand near your mouth: vowels are open and smooth.', items: [['cat', '/kæt/', 'a'], ['bed', '/bed/', 'e'], ['sit', '/sɪt/', 'i'], ['hot', '/hɒt/', 'o'], ['bus', '/bʌs/', 'u'], ['see', '/siː/', 'ee']] },
      { title: 'Short vs Long Vowel', sounds: '/ɪ/ – /iː/', points: ['/ɪ/ is short and relaxed: ship, sit.', '/iː/ is long with a smile: sheep, seat.', 'Length changes the meaning of the word!'], tip: 'For /iː/ smile and stretch the sound. For /ɪ/ relax your lips.', items: [['ship', '/ʃɪp/', '/ɪ/'], ['sheep', '/ʃiːp/', '/iː/'], ['sit', '/sɪt/', '/ɪ/'], ['seat', '/siːt/', '/iː/'], ['live', '/lɪv/', '/ɪ/'], ['leave', '/liːv/', '/iː/'], ['bit', '/bɪt/', '/ɪ/'], ['beat', '/biːt/', '/iː/']] },
      { title: '/p/ vs /b/', sounds: '/p/ – /b/', points: ['/p/ is voiceless: only air, with a small puff.', '/b/ is voiced: your throat vibrates.', 'Arabic speakers often say /b/ for /p/: pen ≠ ben.'], tip: 'Put your hand on your throat: /b/ vibrates, /p/ does not. Hold a paper near your mouth: it moves for /p/.', items: [['pat', '/pæt/', '/p/'], ['bat', '/bæt/', '/b/'], ['pan', '/pæn/', '/p/'], ['ban', '/bæn/', '/b/'], ['pie', '/paɪ/', '/p/'], ['buy', '/baɪ/', '/b/'], ['park', '/pɑːk/', '/p/'], ['bark', '/bɑːk/', '/b/']] },
    ],
    practice: [
      q('How many sounds are in "ship" /ʃɪp/?', ['2', '3', '4'], 1), q('Which word starts with the sound /f/?', ['phone', 'pen', 'bone'], 0), q('Which letter is silent in "knife"?', ['k', 'n', 'f'], 0),
      q('The word "apple" starts with a:', ['vowel sound', 'consonant sound'], 0), q('The word "table" starts with a:', ['vowel sound', 'consonant sound'], 1), q('The word "egg" starts with a:', ['vowel sound', 'consonant sound'], 0),
      q('Which word has the sound /ɪ/?', ['ship', 'sheep'], 0), q('Which word has the sound /iː/?', ['seat', 'sit'], 0), q('Which word has the sound /ɪ/?', ['live', 'leave'], 0),
      q('Which word has the sound /p/?', ['pat', 'bat'], 0), q('Which word has the sound /b/?', ['ban', 'pan'], 0), q('Which word has the sound /p/?', ['pie', 'buy'], 0),
    ],
    readAloud: ['The sheep sit on the seat.', 'Peter buys a big pen in the park.', 'I live in a big city. I eat fish and cheese.', 'Please put the bag on the bed.'],
    discuss: ['Which sounds are easy and which are difficult for you?', 'Do you hear the difference between ship and sheep?', 'How can you practise English sounds every day?', 'Which English word do you love saying?'],
    game: { title: 'Say It Fast!', steps: ['Work in pairs. Student A says one word from a minimal pair. Student B says "A" or "B".', 'Switch roles and count how many you get right.', 'Try: pat / bat, ship / sheep, live / leave, park / bark.'] },
    homework: ['Record a voice note (60 seconds).', 'Say your name and spell it.', 'Read 6 word pairs aloud: ship / sheep, pat / bat, live / leave.'],
  },
  {
    n: 2, level: 'E2', cefr: 'A1', title: 'Sounds That Change Meaning',
    intro: 'Practise /v/ vs /f/, /ʊ/ vs /uː/, the plural -s sounds, and silent letters.',
    warmUp: ['Say these words: very, five, food. Which one is hard for you?', 'How do you say the plural of "bus" and "cat"?'],
    rules: [
      { title: '/v/ vs /f/', sounds: '/v/ – /f/', points: ['/f/ is voiceless: top teeth touch the lower lip, only air.', '/v/ is voiced: same mouth position, but your throat vibrates.', 'Do not say /f/ for /v/: very ≠ ferry.'], tip: 'Feel your throat: /v/ vibrates, /f/ does not.', items: [['very', '/veri/', '/v/'], ['ferry', '/feri/', '/f/'], ['vine', '/vaɪn/', '/v/'], ['fine', '/faɪn/', '/f/'], ['vast', '/vɑːst/', '/v/'], ['fast', '/fɑːst/', '/f/'], ['van', '/væn/', '/v/'], ['fan', '/fæn/', '/f/']] },
      { title: '/ʊ/ vs /uː/', sounds: '/ʊ/ – /uː/', points: ['/ʊ/ is short with relaxed lips: pull, full.', '/uː/ is long with round lips: pool, fool.', 'Length changes the word: look ≠ Luke.'], tip: 'For /uː/ push your lips forward like a small circle.', items: [['pull', '/pʊl/', '/ʊ/'], ['pool', '/puːl/', '/uː/'], ['full', '/fʊl/', '/ʊ/'], ['fool', '/fuːl/', '/uː/'], ['look', '/lʊk/', '/ʊ/'], ['Luke', '/luːk/', '/uː/'], ['foot', '/fʊt/', '/ʊ/'], ['food', '/fuːd/', '/uː/']] },
      { title: 'Plural -s and verb -s', sounds: '/s/ /z/ /ɪz/', points: ['After voiceless sounds (p, t, k, f): /s/ — cats.', 'After voiced sounds and vowels: /z/ — dogs, days.', 'After s, z, sh, ch, j: /ɪz/ — an extra syllable: buses.'], tip: 'The same rule works for he / she / it: works /s/, plays /z/, watches /ɪz/.', items: [['cats', '/kæts/', '/s/'], ['books', '/bʊks/', '/s/'], ['dogs', '/dɒɡz/', '/z/'], ['days', '/deɪz/', '/z/'], ['buses', '/ˈbʌsɪz/', '/ɪz/'], ['watches', '/ˈwɒtʃɪz/', '/ɪz/']] },
      { title: 'Silent Letters (1)', sounds: 'k w h t b', points: ['Some letters are written but not pronounced.', 'k before n: know, knife. w before r: write.', 'b after m: comb. t in listen. h in hour.'], tip: 'Learn silent letters word by word and write them with a different colour.', items: [['know', '/nəʊ/', 'k'], ['knife', '/naɪf/', 'k'], ['write', '/raɪt/', 'w'], ['hour', '/ˈaʊə/', 'h'], ['listen', '/ˈlɪsn/', 't'], ['comb', '/kəʊm/', 'b']] },
    ],
    practice: [
      q('Which word has the sound /v/?', ['very', 'ferry'], 0), q('Which word has the sound /f/?', ['fine', 'vine'], 0), q('Which word has the sound /v/?', ['vast', 'fast'], 0),
      q('Which word has the sound /ʊ/?', ['pull', 'pool'], 0), q('Which word has the sound /uː/?', ['fool', 'full'], 0), q('Which word has the sound /ʊ/?', ['look', 'Luke'], 0),
      q('How do we say the ending of "cats"?', ['/s/', '/z/', '/ɪz/'], 0), q('How do we say the ending of "dogs"?', ['/s/', '/z/', '/ɪz/'], 1), q('How do we say the ending of "boxes"?', ['/s/', '/z/', '/ɪz/'], 2),
      q('Which letter is silent in "write"?', ['w', 'r', 't'], 0), q('Which letter is silent in "hour"?', ['h', 'o', 'u'], 0), q('Which letter is silent in "listen"?', ['l', 't', 'n'], 1),
    ],
    readAloud: ['I have a very fast van and a fine fan.', 'Look at the full pool. It is very cool.', 'She works at two shops and watches two films.', 'I know the knife is on the table. I hear him write.'],
    discuss: ['Which sounds are still difficult for you? Why?', 'Say the plural of ten words you use every day.', 'Which silent letter surprised you most?', 'How can you check pronunciation of a new word?'],
    game: { title: 'Plural Race!', steps: ['Work in teams. The teacher says a noun.', 'Your team says the plural and its ending: /s/, /z/ or /ɪz/.', 'One point for the correct word, one point for the correct sound. Try: bus, cat, dog, watch, book, day.'] },
    homework: ['Record a voice note (60 seconds).', 'Say 5 plural words and name the ending sound.', 'Read: very fast van, fine fan, pull the pool.'],
  },
  {
    n: 3, level: 'E3', cefr: 'A1', title: 'Endings, th and Syllables',
    intro: 'Say -ed endings, the th sounds, /æ/ vs /e/, and count syllables.',
    warmUp: ['Say: "I worked, I played, I wanted." Do the endings sound the same?', 'Where is your tongue when you say "think"?'],
    rules: [
      { title: '-ed endings', sounds: '/t/ /d/ /ɪd/', points: ['After voiceless sounds (p, k, f, s, sh, ch): /t/ — worked.', 'After voiced sounds and vowels: /d/ — played.', 'After t or d: /ɪd/ (extra syllable) — wanted.'], tip: 'Only /ɪd/ adds a syllable: want-ed, need-ed.', items: [['worked', '/wɜːkt/', '/t/'], ['watched', '/wɒtʃt/', '/t/'], ['played', '/pleɪd/', '/d/'], ['listened', '/ˈlɪsnd/', '/d/'], ['wanted', '/ˈwɒntɪd/', '/ɪd/'], ['needed', '/ˈniːdɪd/', '/ɪd/']] },
      { title: 'th: /θ/ and /ð/', sounds: '/θ/ /ð/', points: ['/θ/ = tongue between the teeth, only air: think.', '/ð/ = tongue between the teeth + voice: this.', 'Do not replace them with /s/, /t/, /z/ or /d/.'], tip: 'Put your tongue gently between your teeth and blow air.', items: [['think', '/θɪŋk/', '/θ/'], ['three', '/θriː/', '/θ/'], ['thank', '/θæŋk/', '/θ/'], ['this', '/ðɪs/', '/ð/'], ['mother', '/ˈmʌðə/', '/ð/'], ['they', '/ðeɪ/', '/ð/']] },
      { title: '/æ/ vs /e/', sounds: '/æ/ – /e/', points: ['/æ/ is a wide open mouth: bad, man.', '/e/ is a smaller mouth: bed, men.', 'Arabic speakers often say /e/ for /æ/.'], tip: 'For /æ/ open your mouth like a yawn. For /e/ smile a little.', items: [['bad', '/bæd/', '/æ/'], ['bed', '/bed/', '/e/'], ['man', '/mæn/', '/æ/'], ['men', '/men/', '/e/'], ['pan', '/pæn/', '/æ/'], ['pen', '/pen/', '/e/'], ['sat', '/sæt/', '/æ/'], ['set', '/set/', '/e/']] },
      { title: 'Syllables', sounds: '1 2 3 syllables', points: ['A syllable has one vowel sound.', 'book = 1 syllable, ta-ble = 2, ba-na-na = 3.', 'Clap the syllables to feel the rhythm.'], tip: 'Clap your hands for each syllable as you say the word.', items: [['book', '/bʊk/', '1'], ['table', '/ˈteɪbl/', '2'], ['banana', '/bəˈnɑːnə/', '3'], ['computer', '/kəmˈpjuːtə/', '3'], ['beautiful', '/ˈbjuːtɪfl/', '3'], ['hospital', '/ˈhɒspɪtl/', '3']] },
    ],
    practice: [
      q('How do we say the ending of "stopped"?', ['/t/', '/d/', '/ɪd/'], 0), q('How do we say the ending of "cleaned"?', ['/t/', '/d/', '/ɪd/'], 1), q('How do we say the ending of "visited"?', ['/t/', '/d/', '/ɪd/'], 2),
      q('Which word has /ð/?', ['think', 'this'], 1), q('Which word has /θ/?', ['three', 'they'], 0), q('Which word starts with /ð/?', ['thank', 'that'], 1),
      q('Which word has the sound /æ/?', ['bad', 'bed'], 0), q('Which word has the sound /e/?', ['men', 'man'], 0), q('Which word has the sound /æ/?', ['pan', 'pen'], 0),
      q('How many syllables in "water"?', ['1', '2', '3'], 1), q('How many syllables in "tomorrow"?', ['2', '3', '4'], 1), q('How many syllables in "internet"?', ['2', '3', '4'], 1),
    ],
    readAloud: ['I played football and watched a film yesterday.', 'Thank you. This is the third time.', 'The man has a bad cold. Ten men sat on the bed.', 'I wanted to visit my mother and brother.'],
    discuss: ['What did you do yesterday? Use three past verbs.', 'Which -ed ending is hardest for you?', 'Say your full name. How many syllables does it have?', 'Which words with th do you use every day?'],
    game: { title: 'Clap It!', steps: ['Work in pairs. Student A says a word. Student B claps the syllables and says the number.', 'Then say the -ed ending of a past verb: /t/, /d/ or /ɪd/.', 'Try: banana, hospital, wanted, watched, played, computer.'] },
    homework: ['Record a voice note (60 seconds).', 'Tell us what you did yesterday using 5 past verbs.', 'Say the -ed ending of each verb.'],
  },
  {
    n: 4, level: 'Pre 1', cefr: 'A2', title: 'Nasals, R and Word Stress',
    intro: 'Practise /ŋ/, /r/ vs /l/, 2-syllable word stress, and -teen vs -ty numbers.',
    warmUp: ['Say "singing" and "running". What sound is at the end?', 'Say "right" and "light". Do they sound different to you?'],
    rules: [
      { title: '/n/ vs /ŋ/', sounds: '/n/ – /ŋ/', points: ['/ŋ/ is made at the back of the mouth, with air through the nose.', '-ing words end in /ɪŋ/: do not add a hard /g/.', '/n/ stays at the tip of the tongue: sin /sɪn/.'], tip: 'Say "sing" and keep your tongue back. Do not finish with /g/.', items: [['sin', '/sɪn/', '/n/'], ['sing', '/sɪŋ/', '/ŋ/'], ['thin', '/θɪn/', '/n/'], ['thing', '/θɪŋ/', '/ŋ/'], ['ran', '/ræn/', '/n/'], ['rang', '/ræŋ/', '/ŋ/'], ['win', '/wɪn/', '/n/'], ['wing', '/wɪŋ/', '/ŋ/']] },
      { title: '/r/ vs /l/', sounds: '/r/ – /l/', points: ['/r/: the tongue curls back and does NOT touch the roof of the mouth.', '/l/: the tip of the tongue touches the ridge behind the top teeth.', 'Do not roll the English /r/ like in Arabic.'], tip: 'For /l/ feel your tongue touch the top. For /r/ nothing touches.', items: [['right', '/raɪt/', '/r/'], ['light', '/laɪt/', '/l/'], ['rock', '/rɒk/', '/r/'], ['lock', '/lɒk/', '/l/'], ['road', '/rəʊd/', '/r/'], ['load', '/ləʊd/', '/l/'], ['grass', '/ɡrɑːs/', '/r/'], ['glass', '/ɡlɑːs/', '/l/']] },
      { title: 'Word stress (2 syllables)', sounds: '1st or 2nd syllable', points: ['2-syllable nouns and adjectives: stress the 1st syllable — TAble, HAPpy.', '2-syllable verbs: stress the 2nd syllable — reLAX, beGIN.', 'The stressed syllable is longer, louder and higher.'], tip: 'Tap the table on the stressed syllable.', items: [['table', '/ˈteɪbl/', '1st'], ['happy', '/ˈhæpi/', '1st'], ['doctor', '/ˈdɒktə/', '1st'], ['relax', '/rɪˈlæks/', '2nd'], ['begin', '/bɪˈɡɪn/', '2nd'], ['agree', '/əˈɡriː/', '2nd']] },
      { title: '-teen vs -ty numbers', sounds: 'thirTEEN / THIRty', points: ['-teen numbers: stress the END — thirTEEN, long /iː/.', '-ty numbers: stress the START — THIRty, short /i/.', 'Say the final /n/ clearly in -teen.'], tip: 'Listen for the long /iː/ to hear -teen.', items: [['thirteen', '/ˌθɜːˈtiːn/', '13'], ['thirty', '/ˈθɜːti/', '30'], ['fourteen', '/ˌfɔːˈtiːn/', '14'], ['forty', '/ˈfɔːti/', '40'], ['fifteen', '/ˌfɪfˈtiːn/', '15'], ['fifty', '/ˈfɪfti/', '50']] },
    ],
    practice: [
      q('Which word has the sound /n/?', ['sin', 'sing'], 0), q('Which word has the sound /ŋ/?', ['thing', 'thin'], 0), q('Which word has the sound /n/?', ['ran', 'rang'], 0),
      q('Which word has the sound /r/?', ['right', 'light'], 0), q('Which word has the sound /l/?', ['lock', 'rock'], 0), q('Which word has the sound /r/?', ['road', 'load'], 0),
      q('Where is the stress in "doctor"?', ['1st', '2nd'], 0), q('Where is the stress in "agree"?', ['1st', '2nd'], 1), q('Where is the stress in "happy"?', ['1st', '2nd'], 0),
      q('Which number is stressed on the first syllable?', ['sixteen', 'sixty'], 1), q('Which one is 40?', ['forty', 'fourteen'], 0), q('Which one ends with a long /iː/ + n?', ['seventy', 'seventeen'], 1),
    ],
    readAloud: ['I am singing and running in the bright light.', 'The right road is long. Please load the glass.', 'I get up at thirty past seven. I have fifteen minutes.', 'Can you give me forty pounds? No, only fourteen!'],
    discuss: ['What are you doing right now? Use -ing verbs.', 'Say your phone number. Be clear with -teen and -ty.', 'Which is harder for you: r or l? Why?', 'Which 2-syllable words do you say every day?'],
    game: { title: 'Number Dictation!', steps: ['Work in pairs. Student A says a number: 13, 30, 14, 40, 15, 50.', 'Student B writes it. Then switch.', 'Check the stress together: thirTEEN or THIRty?'] },
    homework: ['Record a voice note (60 seconds).', 'Say 5 -ing sentences.', 'Say 6 numbers: 13, 30, 14, 40, 15, 50.'],
  },
  {
    n: 5, level: 'Pre 2', cefr: 'A2', title: 'Consonant Clusters and Spelling',
    intro: 'Practise /ʃ/ vs /tʃ/, /dʒ/ and /ʒ/, the magic e, and more silent letters.',
    warmUp: ['Say "ship" and "chip". What is the difference?', 'Say "hat" and "hate". What changes?'],
    rules: [
      { title: '/ʃ/ vs /tʃ/', sounds: '/ʃ/ – /tʃ/', points: ['/ʃ/ is a long, smooth sound: ship, wash (like "shh").', '/tʃ/ starts with a stop, then releases: chip, watch.', 'Think "shhh" for /ʃ/ and "t + sh" for /tʃ/.'], tip: 'For /tʃ/ stop the air with your tongue first, then release.', items: [['ship', '/ʃɪp/', '/ʃ/'], ['chip', '/tʃɪp/', '/tʃ/'], ['sheep', '/ʃiːp/', '/ʃ/'], ['cheap', '/tʃiːp/', '/tʃ/'], ['wash', '/wɒʃ/', '/ʃ/'], ['watch', '/wɒtʃ/', '/tʃ/'], ['share', '/ʃeə/', '/ʃ/'], ['chair', '/tʃeə/', '/tʃ/']] },
      { title: '/dʒ/ and /ʒ/', sounds: '/dʒ/ /ʒ/', points: ['/dʒ/ is like "j" in job: stop, then release with voice.', '/ʒ/ is a smooth buzz with no stop: vision.', '/ʒ/ is rare at the start of words.'], tip: '/ʒ/ is the voiced version of /ʃ/: put your hand on your throat.', items: [['job', '/dʒɒb/', '/dʒ/'], ['judge', '/dʒʌdʒ/', '/dʒ/'], ['jeans', '/dʒiːnz/', '/dʒ/'], ['vision', '/ˈvɪʒn/', '/ʒ/'], ['measure', '/ˈmeʒə/', '/ʒ/'], ['usually', '/ˈjuːʒuəli/', '/ʒ/']] },
      { title: 'The magic e', sounds: 'a→/eɪ/ i→/aɪ/ o→/əʊ/', points: ['A silent e at the end makes the vowel say its name.', 'a → /eɪ/, i → /aɪ/, o → /əʊ/, u → /juː/.', 'No magic e = short vowel: hat, kit, hop, cut.'], tip: 'Cover the final e with your finger: the word changes sound.', items: [['hat', '/hæt/', 'short'], ['hate', '/heɪt/', 'long'], ['kit', '/kɪt/', 'short'], ['kite', '/kaɪt/', 'long'], ['hop', '/hɒp/', 'short'], ['hope', '/həʊp/', 'long']] },
      { title: 'Silent Letters (2)', sounds: 'gh t p s', points: ['gh is silent in many words: night, daughter.', 't in castle, p in psychology and receipt, s in island.', 'When in doubt, check the dictionary audio.'], tip: 'Say each word slowly, then say it again without the silent letter.', items: [['night', '/naɪt/', 'gh'], ['daughter', '/ˈdɔːtə/', 'gh'], ['castle', '/ˈkɑːsl/', 't'], ['psychology', '/saɪˈkɒlədʒi/', 'p'], ['island', '/ˈaɪlənd/', 's'], ['receipt', '/rɪˈsiːt/', 'p']] },
    ],
    practice: [
      q('Which word has the sound /ʃ/?', ['ship', 'chip'], 0), q('Which word has the sound /tʃ/?', ['cheap', 'sheep'], 0), q('Which word has the sound /ʃ/?', ['wash', 'watch'], 0),
      q('Which word has /ʒ/?', ['judge', 'measure'], 1), q('Which word starts with /dʒ/?', ['jeans', 'vision'], 0), q('Which word has /ʒ/?', ['usually', 'job'], 0),
      q('Which word has a long vowel?', ['kit', 'kite'], 1), q('Which word has a long vowel?', ['hop', 'hope'], 1), q('Which word has a long vowel?', ['cute', 'cut'], 0),
      q('Which letters are silent in "night"?', ['gh', 'n', 't'], 0), q('Which letter is silent in "castle"?', ['c', 't', 'l'], 1), q('Which letter is silent in "island"?', ['s', 'l', 'd'], 0),
    ],
    readAloud: ['She washes the ships and watches the sheep.', 'The judge wears jeans in his usual job.', 'I hope to take a kite to the park at night.', 'The daughter has a receipt for the castle.'],
    discuss: ['What do you usually do at night? Say it clearly.', 'Which words with magic e do you use often?', 'Do you prefer cheap or expensive things? Why?', 'Which spelling surprises you in English?'],
    game: { title: 'Magic e Challenge!', steps: ['Work in teams. The teacher says a short word: hat, kit, hop, cut.', 'Your team says the long word with magic e and spells it.', 'Points for the correct sound and spelling.'] },
    homework: ['Record a voice note (60 seconds).', 'Say 3 pairs: ship / chip, hat / hate, kit / kite.', 'Say a sentence with a silent letter.'],
  },
  {
    n: 6, level: 'Pre 3', cefr: 'A2', title: 'The Schwa and Weak Forms',
    intro: 'Learn the schwa /ə/, noun vs verb stress, weak forms, and compound noun stress.',
    warmUp: ['Say "banana". Which syllable is the strongest?', 'Say "a cup of tea" slowly. Now say it fast. What changes?'],
    rules: [
      { title: 'The schwa /ə/', sounds: '/ə/', points: ['/ə/ is the most common sound in English.', 'It is short, weak and relaxed: the mouth does nothing.', 'It only appears in unstressed syllables.'], tip: 'Say "uh" very quickly and quietly.', items: [['about', '/əˈbaʊt/', 'a-'], ['teacher', '/ˈtiːtʃə/', '-er'], ['banana', '/bəˈnɑːnə/', 'a, a'], ['family', '/ˈfæməli/', '-a-'], ['today', '/təˈdeɪ/', 'to-'], ['doctor', '/ˈdɒktə/', '-or']] },
      { title: 'Noun vs verb stress', sounds: 'REcord / reCORD', points: ['Many 2-syllable words are both nouns and verbs.', 'Noun: stress the 1st syllable — a REcord.', 'Verb: stress the 2nd syllable — to reCORD.'], tip: 'Say "a PREsent" for a gift and "to preSENT" for a talk.', items: [['a record', '/ˈrekɔːd/', 'noun'], ['to record', '/rɪˈkɔːd/', 'verb'], ['a present', '/ˈpreznt/', 'noun'], ['to present', '/prɪˈzent/', 'verb'], ['an import', '/ˈɪmpɔːt/', 'noun'], ['to import', '/ɪmˈpɔːt/', 'verb']] },
      { title: 'Weak forms', sounds: 'to /tə/ for /fə/ and /ən/', points: ['Small grammar words are weak: to /tə/, for /fə/, and /ən/, of /əv/.', 'Say them quickly and quietly: "cup of tea" /kʌp əv tiː/.', 'Content words (nouns, verbs) stay strong.'], tip: 'Do not stress small words: say "I WANT to GO", not "I want TO GO".', items: [['to', '/tə/', ''], ['for', '/fə/', ''], ['and', '/ən/', ''], ['of', '/əv/', ''], ['a', '/ə/', ''], ['the', '/ðə/', '']] },
      { title: 'Compound noun stress', sounds: 'GREENhouse vs green HOUSE', points: ['Compound noun (one idea): stress the FIRST part — GREENhouse.', 'Adjective + noun (two ideas): stress the noun — green HOUSE.', 'BLACKboard = a school board; black BOARD = any board that is black.'], tip: 'Stress changes the meaning, not only the sound.', items: [['greenhouse', '/ˈɡriːnhaʊs/', '1st'], ['green house', '/ˌɡriːn ˈhaʊs/', '2nd'], ['hotdog', '/ˈhɒtdɒɡ/', '1st'], ['hot dog', '/ˌhɒt ˈdɒɡ/', '2nd'], ['blackboard', '/ˈblækbɔːd/', '1st'], ['black board', '/ˌblæk ˈbɔːd/', '2nd']] },
    ],
    practice: [
      q('Which syllable has /ə/ in "about"?', ['a-', '-bout'], 0), q('Which syllable has /ə/ in "teacher"?', ['tea-', '-cher'], 1), q('Which sounds have /ə/ in "banana"?', ['1st and 3rd', '2nd only'], 0),
      q('Stress on the 1st syllable usually means:', ['noun', 'verb'], 0), q('"a PREsent" is a:', ['noun', 'verb'], 0), q('"to inCREASE" is a:', ['noun', 'verb'], 1),
      q('How do we say "to" in "I want to go"?', ['/tuː/', '/tə/'], 1), q('How do we say "of" in "cup of tea"?', ['/ɒv/', '/əv/'], 1), q('Which word is usually stressed?', ['for', 'coffee'], 1),
      q('"GREENhouse" is:', ['a place for plants', 'a house that is green'], 0), q('"a hot DOG" means:', ['a dog that is hot', 'a sausage sandwich'], 0), q('"BLACKboard" is:', ['a school board', 'a board that is black'], 0),
    ],
    readAloud: ['I want to go to the shop for a cup of tea.', 'She is a teacher and he is a doctor.', 'Please record a song and present it today.', 'We saw a greenhouse near the blackboard.'],
    discuss: ['What do you want to do today?', 'Which small words do you stress by mistake?', 'Say five noun / verb pairs you know.', 'Describe a place you know with compound nouns.'],
    game: { title: 'Shadow the Teacher!', steps: ['Work in pairs. Student A reads a sentence quickly. Student B repeats it with weak forms.', 'Check: to /tə/, for /fə/, and /ən/, of /əv/.', 'Switch roles after three sentences.'] },
    homework: ['Record a voice note (60 seconds).', 'Read 3 sentences with weak forms.', 'Say 3 noun / verb pairs with correct stress.'],
  },
  {
    n: 7, level: 'Inter 1', cefr: 'B1', title: 'Rhythm and Connected Speech',
    intro: 'Learn sentence stress, linking, -tion / -sion words, and /ɜː/ vs /ɔː/.',
    warmUp: ['Say "I want to buy a new phone" slowly, then at normal speed. What changes?', 'Which English words do you pronounce differently when you speak fast?'],
    rules: [
      { title: 'Sentence stress', sounds: 'CONTENT words are strong', points: ['Stress content words: nouns, main verbs, adjectives, adverbs.', 'Say function words (the, a, and, is, to) quickly and weakly.', '"I WANT to BUY a NEW PHONE."'], tip: 'Tap the table on the stressed words. You get the rhythm.', items: [['buy', '', 'content'], ['the', '', 'function'], ['coffee', '', 'content'], ['and', '', 'function'], ['tired', '', 'content'], ['was', '', 'function']] },
      { title: 'Linking words', sounds: 'consonant + vowel', points: ['When a word ends in a consonant and the next starts with a vowel, join them.', '"turn off" sounds like "tur-noff", "pick it up" like "pi-ki-tup".', 'Do not stop between the words.'], tip: 'Say the phrase as ONE long word.', items: [['turn off', '/ˈtɜː nɒf/', ''], ['an apple', '/ə ˈnæpl/', ''], ['look at it', '/lʊ kæ tɪt/', ''], ['pick it up', '/pɪ kɪ ˈtʌp/', ''], ['not at all', '/nɒ tə ˈtɔːl/', ''], ['turn it on', '/tɜː nɪ ˈtɒn/', '']] },
      { title: '-tion and -sion', sounds: '/ʃn/ /ʒn/', points: ['-tion = /ʃn/: station /ˈsteɪʃn/.', '-sion after a vowel = /ʒn/: decision /dɪˈsɪʒn/.', 'The stress is on the syllable BEFORE -tion: inforMAtion.'], tip: 'Never say "tee-on" for -tion. Say "shun".', items: [['information', '/ˌɪnfəˈmeɪʃn/', ''], ['decision', '/dɪˈsɪʒn/', ''], ['station', '/ˈsteɪʃn/', ''], ['television', '/ˈtelɪvɪʒn/', ''], ['conversation', '/ˌkɒnvəˈseɪʃn/', ''], ['vacation', '/vəˈkeɪʃn/', '']] },
      { title: '/ɜː/ vs /ɔː/', sounds: '/ɜː/ – /ɔː/', points: ['/ɜː/ is a neutral, relaxed long vowel: shirt, work, bird.', '/ɔː/ has round lips and a lower tongue: short, walk, board.', 'Both are long: hold them.'], tip: 'Round your lips for /ɔː/. Keep them relaxed for /ɜː/.', items: [['shirt', '/ʃɜːt/', '/ɜː/'], ['short', '/ʃɔːt/', '/ɔː/'], ['turn', '/tɜːn/', '/ɜː/'], ['torn', '/tɔːn/', '/ɔː/'], ['work', '/wɜːk/', '/ɜː/'], ['walk', '/wɔːk/', '/ɔː/'], ['bird', '/bɜːd/', '/ɜː/'], ['board', '/bɔːd/', '/ɔː/']] },
    ],
    practice: [
      q('Which words are usually stressed in "I want to buy a new phone"?', ['want, buy, new, phone', 'I, to, a'], 0), q('Which is a function word?', ['and', 'dinner'], 0), q('Which are stressed in "Where is the station?"', ['where, station', 'is, the'], 0),
      q('"turn off" sounds like:', ['turn-off', 'tur-noff'], 1), q('"pick it up" sounds like:', ['pi-ki-tup', 'pick it up'], 0), q('"look at it" sounds like:', ['loo-ka-tit', 'look at it'], 0),
      q('-tion is pronounced:', ['/ʃn/', '/tɪɒn/'], 0), q('"decision" has the sound:', ['/ʒ/', '/ʃ/'], 0), q('Stress in "information":', ['in-for-MA-tion', 'IN-for-ma-tion'], 0),
      q('Which word has the sound /ɜː/?', ['shirt', 'short'], 0), q('Which word has the sound /ɔː/?', ['torn', 'turn'], 0), q('Which word has the sound /ɜː/?', ['work', 'walk'], 0),
    ],
    readAloud: ['I want to turn off the TV and pick it up.', 'The information about the station was very clear.', 'My shirt is short and torn.', 'She works at the airport and walks to the board.'],
    discuss: ['What is your favourite conversation topic? Why?', 'Which words do you link when you speak fast?', 'Do you prefer to make decisions fast or slowly?', 'Which sounds still need more practice for you?'],
    game: { title: 'Chunk It!', steps: ['Work in pairs. Student A reads a sentence with linking: "Turn it off at eleven."', 'Student B repeats it as one connected line.', 'Tap the rhythm together before you start.'] },
    homework: ['Record a voice note (60 seconds).', 'Read 3 sentences with linking.', 'Say 5 words with -tion or -sion.'],
  },
  {
    n: 8, level: 'Inter 2', cefr: 'B1', title: 'Intonation',
    intro: 'Use falling and rising intonation, question tags, and link with /j/, /w/ and /r/.',
    warmUp: ['Say "Really?" in two ways: surprised and bored. How is it different?', 'Does your voice go up or down at the end of a question?'],
    rules: [
      { title: 'Falling intonation', sounds: '↘ statements, Wh- questions', points: ['Falling ↘: statements, Wh- questions (What? Where?), commands.', 'The voice falls on the last stressed word: "I live in CAIro ↘".', 'Falling means finished and sure.'], tip: 'Use your hand: move it down with your voice.', items: [['Statements', '', '↘'], ['Wh- questions', '', '↘'], ['Commands', '', '↘'], ['Yes/No questions', '', '↗'], ['Lists', '', '↗ ↗ ↘'], ['Surprise', '', '↗']] },
      { title: 'Rising intonation', sounds: '↗ yes/no questions, lists', points: ['Rising ↗: yes/no questions — "Are you ready? ↗".', 'Lists: "tea ↗, coffee ↗ and milk ↘".', 'Rising shows a question or "more to come".'], tip: 'Use your hand: move it up with your voice.', items: [['Are you OK?', '', '↗'], ['Do you like tea?', '', '↗'], ['Tea, coffee,', '', '↗'], ['and milk.', '', '↘'], ['Really?', '', '↗'], ['Thank you.', '', '↘']] },
      { title: 'Question tags', sounds: '↘ sure ↗ asking', points: ['Falling tag ↘ = you are sure and want agreement: "Nice day, isn\'t it? ↘".', 'Rising tag ↗ = you are really asking: "You\'re new, aren\'t you? ↗".', 'Positive sentence → negative tag. Negative → positive tag.'], tip: 'Ask yourself: do I know the answer? Falling = yes. Rising = no.', items: [["Nice day, isn't it?", '', '↘ sure'], ["You're new, aren't you?", '', '↗ asking'], ["It's cold, isn't it?", '', '↘ sure'], ["You can swim, can't you?", '', '↗ asking'], ["He isn't here, is he?", '', '↗ asking'], ["That was fun, wasn't it?", '', '↘ sure']] },
      { title: 'Linking /j/ /w/ /r/', sounds: '/j/ /w/ /r/', points: ['Vowel + vowel: add a small /j/ or /w/ link.', 'After /iː/ /aɪ/ /eɪ/: /j/ — I am → "I-yam".', 'After /uː/ /əʊ/ /aʊ/: /w/ — go on → "go-won". Linking /r/: far away → "fa-ra-way".'], tip: 'The link helps your speech flow like water.', items: [['I am', '/aɪ jæm/', ''], ['go on', '/ɡəʊ wɒn/', ''], ['do it', '/duː wɪt/', ''], ['far away', '/fɑː rəˈweɪ/', ''], ['idea of', '/aɪˈdɪə rəv/', ''], ['my aunt', '/maɪ jɑːnt/', '']] },
    ],
    practice: [
      q('"Where do you live?" ends with:', ['falling ↘', 'rising ↗'], 0), q('"Open the door." ends with:', ['falling ↘', 'rising ↗'], 0), q('Which usually falls?', ['What is your name?', 'Is it Ahmed?'], 0),
      q('"Is it big?" ends with:', ['falling ↘', 'rising ↗'], 1), q('In a list, the last item:', ['rises ↗', 'falls ↘'], 1), q('Which question rises?', ['Where is he?', 'Is he here?'], 1),
      q('A tag that is a real question:', ['rises ↗', 'falls ↘'], 0), q('A tag to get agreement:', ['falls ↘', 'rises ↗'], 0), q('"You like tea, ___ you?"', ["don't", 'do'], 0),
      q('"go on" links with:', ['/j/', '/w/'], 1), q('"I am" links with:', ['/j/', '/w/'], 0), q('"far away" links with:', ['/r/', '/k/'], 0),
    ],
    readAloud: ['Where do you work? I work in Cairo.', 'Are you tired? Do you want tea?', "It is a nice day, isn't it?", 'I am going on a trip. It is far away.'],
    discuss: ['How does your voice change when you are excited?', 'Which questions do you ask every day? Use rising intonation.', 'Say "I don\'t know" in three moods.', 'Which intonation habits from Arabic can help you in English?'],
    game: { title: 'Mood Reader!', steps: ['Work in pairs. Student A says "Really?" with one mood: surprised, bored or happy.', 'Student B guesses the mood from the intonation.', 'Switch roles and try other short phrases.'] },
    homework: ['Record a voice note (60 seconds).', 'Read 3 questions with the correct intonation.', 'Say 2 question tags with falling and rising intonation.'],
  },
  {
    n: 9, level: 'Inter 3', cefr: 'B1+', title: 'Fast Speech',
    intro: 'Understand elision, assimilation, can / can\'t, and informal reductions.',
    warmUp: ['Say "next day" slowly. Now say it fast. What sound disappears?', 'What does "wanna" mean?'],
    rules: [
      { title: 'Elision (lost sounds)', sounds: '/t/ and /d/ disappear', points: ['In fast speech we often drop /t/ and /d/ between consonants.', '"next day" → "nex day"; "last night" → "las night".', 'Also: "friends" → "frenz", "postman" → "posman".'], tip: 'Listen for the missing sound, do not look for it.', items: [['next day', '/neks ˈdeɪ/', ''], ['last night', '/lɑːs ˈnaɪt/', ''], ['friends', '/frenz/', ''], ['handbag', '/ˈhæmbæɡ/', ''], ['old man', '/əʊl ˈmæn/', ''], ['postman', '/ˈpəʊsmən/', '']] },
      { title: 'Assimilation', sounds: 'sounds change', points: ['Sounds change to be like the next sound.', 'n → m before p/b: "ten people" /tem piːpl/.', 'd + you → /dʒ/; t + you → /tʃ/; s + you → /ʃ/: "did you" /dɪdʒu/.'], tip: 'Say "did you" fast: you will naturally say "dijoo".', items: [['ten people', '/tem ˈpiːpl/', ''], ['good boy', '/ɡʊb ˈbɔɪ/', ''], ['would you', '/ˈwʊdʒu/', ''], ['did you', '/ˈdɪdʒu/', ''], ["don't you", '/ˈdəʊntʃu/', ''], ['miss you', '/ˈmɪʃu/', '']] },
      { title: "can vs can't", sounds: '/kən/ vs /kɑːnt/', points: ['"can" is weak /kən/ before a verb: "I can swim".', '"can\'t" is strong /kɑːnt/ with a long vowel (US: /kænt/).', "Listen for the long vowel and the stress to hear can't."], tip: 'In short answers "can" is strong: "Yes, I can /kæn/".', items: [['can', '/kən/', 'weak'], ["can't", '/kɑːnt/', 'strong'], ['Yes, I can.', '/kæn/', 'strong'], ['Can you…?', '/kən juː/', 'weak'], ["couldn't", '/ˈkʊdnt/', 'strong'], ['could', '/kəd/', 'weak']] },
      { title: 'Informal reductions', sounds: 'gonna wanna gotta', points: ['Native speakers reduce words in fast, informal speech.', 'Use them to understand, not in writing or formal speech.', '"I\'m gonna go" = "I am going to go".'], tip: 'Learn to hear them first. Use them later with friends.', items: [['gonna', '/ˈɡʌnə/', 'going to'], ['wanna', '/ˈwɒnə/', 'want to'], ['gotta', '/ˈɡɒtə/', 'got to'], ['hafta', '/ˈhæftə/', 'have to'], ['kinda', '/ˈkaɪndə/', 'kind of'], ['lemme', '/ˈlemi/', 'let me']] },
    ],
    practice: [
      q('In fast speech "next day" sounds like:', ['nex day', 'next-ay'], 0), q('"postman" sounds like:', ['posman', 'post-man'], 0), q('"last night" sounds like:', ['las night', 'lass-tonight'], 0),
      q('"did you" sounds like:', ['did-you', 'dijoo'], 1), q('"ten people" sounds like:', ['tem people', 'ten people'], 0), q('"don\'t you" sounds like:', ['dontchoo', 'don-too'], 0),
      q('In "I can swim", can is:', ['weak /kən/', 'strong /kæn/'], 0), q('In "Yes, I can.", can is:', ['strong /kæn/', 'weak /kən/'], 0), q('Which has a long vowel?', ["can't", 'can'], 0),
      q('"wanna" =', ['want to', 'went to'], 0), q('"gotta" =', ['got to / have to', 'go to'], 0), q('"lemme" =', ['let me', 'left me'], 0),
    ],
    readAloud: ["Next day I can't go to the last night party.", 'Did you meet the old man at the station?', "I'm gonna call you. Do you wanna come?", 'Would you like ten people at the party?'],
    discuss: ['Do you understand fast speech in series and films? Why or why not?', 'Which reductions do you hear most often?', 'How can you train your ear for connected speech?', 'Is it OK to use "gonna" and "wanna" at work?'],
    game: { title: 'Fast Speech Detective!', steps: ['Work in teams. The teacher says a phrase fast: "Whaddya wanna do?"', 'Your team writes the full sentence: "What do you want to do?"', 'The first team with the correct full sentence wins a point.'] },
    homework: ['Record a voice note (60 seconds).', 'Say 3 sentences with "gonna", "wanna", "gotta".', 'Say 2 phrases with assimilation: "did you", "would you".'],
  },
  {
    n: 10, level: 'Upper 1', cefr: 'B2', title: 'Stress, Rhythm and Chunks',
    intro: 'Master stress shift with suffixes, English rhythm, thought groups, and contrastive stress.',
    warmUp: ['Say "photograph" and "photography". Where is the stress in each?', 'Does English have a beat? Tap it while you say "I like coffee".'],
    rules: [
      { title: 'Stress shift with suffixes', sounds: '-ic -ity -y', points: ['Suffixes can move the stress to a new syllable.', '-ic and -ity: stress the syllable BEFORE the suffix — econOMic, possiBIlity.', 'Compare: PHOtograph, phoTOgraphy, photoGRAPHic.'], tip: 'When you learn a word, learn its stress too.', items: [['photograph', '/ˈfəʊtəɡrɑːf/', '1st'], ['photography', '/fəˈtɒɡrəfi/', '2nd'], ['photographic', '/ˌfəʊtəˈɡræfɪk/', '3rd'], ['economy', '/ɪˈkɒnəmi/', '2nd'], ['economic', '/ˌiːkəˈnɒmɪk/', '3rd'], ['politics', '/ˈpɒlətɪks/', '1st']] },
      { title: 'Rhythm', sounds: 'stress-timed language', points: ['English is stress-timed: stressed syllables come at regular times.', 'Unstressed syllables are squeezed to fit the beat.', 'Same beat: "CATS eat FISH" and "The CATS are EATing the FISH".'], tip: 'Tap a steady beat and fit the words between the taps.', items: [['CATS eat FISH', '', '3 beats'], ['The CATS are EATing FISH', '', '3 beats'], ['The CATS have been EATing FISH', '', '3 beats']] },
      { title: 'Thought groups', sounds: 'chunks and pauses', points: ['Speakers divide speech into thought groups (chunks).', 'Pause briefly at the end of each chunk, usually 3–5 words.', 'The last stressed word in a chunk gets the main stress and pitch change.'], tip: 'Read aloud with a pencil: mark a slash / after each chunk.', items: [['After work, / I go to the gym.', '', '2 chunks'], ['If it rains, / we stay home.', '', '2 chunks'], ['Last week, / I met an old friend.', '', '2 chunks']] },
      { title: 'Contrastive stress', sounds: 'stress changes meaning', points: ['Stress the word you want to correct or highlight.', 'Same sentence, different meaning: "I didn\'t say HE took it" / "I didn\'t SAY he took it".', 'The stressed word gets higher pitch, louder, longer.'], tip: 'Choose the word that is NEW or different. Stress that word.', items: [['I like TEA.', '', 'not coffee'], ['I LIKE tea.', '', 'not hate'], ['MY car is red.', '', 'not yours'], ['My car is RED.', '', 'not blue'], ['SHE called me.', '', 'not he'], ['She CALLED me.', '', 'not texted']] },
    ],
    practice: [
      q('Stress in "photography":', ['PHO-to-gra-phy', 'pho-TO-gra-phy'], 1), q('Stress in "economic":', ['e-co-NO-mic', 'E-co-no-mic'], 0), q('Stress in "possibility":', ['pos-si-BIL-i-ty', 'POS-si-bil-i-ty'], 0),
      q('How many beats in "The CATS are EATing FISH"?', ['3', '5'], 0), q('Which syllables get squeezed?', ['unstressed', 'stressed'], 0), q('Rhythm in English is:', ['stress-timed', 'syllable-timed'], 0),
      q('Where do we pause: "After work I go home"?', ['After work | I go home', 'After | work I go home'], 0), q('Where do we pause: "If it rains we stay home"?', ['If it rains | we stay home', 'If | it rains we stay home'], 0), q('A thought group is usually:', ['3–5 words', 'one word only'], 0),
      q('"I like TEA" means:', ['not coffee', 'not hate'], 0), q('"MY car is red" means:', ['not yours', 'not blue'], 0), q('"She CALLED me" means:', ['not texted', 'not he'], 0),
    ],
    readAloud: ['In my opinion, / photography is an important art.', 'After work, / I usually go to the gym.', "I didn't say he took it. I said SHE took it.", 'The economy is growing, but possibility is limited.'],
    discuss: ['Which words changed stress when you learned the suffix?', 'Choose a sentence and stress different words. What changes?', 'Record yourself: do you pause in the right places?', 'Why does rhythm matter for understanding?'],
    game: { title: 'Stress Detective!', steps: ['Work in teams. The teacher says a sentence with contrastive stress: "I like TEA."', 'Your team says what it means: "not coffee".', 'Switch: your team says a sentence with stress, the other team explains it.'] },
    homework: ['Record a voice note (90 seconds).', 'Say the same sentence 3 times, stressing 3 different words.', 'Say 5 words with -ic / -ity and mark the stress.'],
  },
  {
    n: 11, level: 'Upper 2', cefr: 'B2+', title: 'Accents and Connected Detail',
    intro: 'Hear and use flapping /t/, glottal stops, UK vs US differences, and syllabic consonants.',
    warmUp: ['Say "water" like an American and like a Brit. What changes?', 'Which English accent do you hear most? Which do you want to speak with?'],
    rules: [
      { title: 'T-flapping (American)', sounds: '/t/ → /ɾ/', points: ['In American English /t/ between vowels becomes a quick /ɾ/ (a soft d).', 'water → "wader", better → "bedder", city → "siddy".', 'It happens when /t/ is between vowels and the second syllable is unstressed.'], tip: 'Say "wader": the tongue taps once behind the top teeth.', items: [['water', '/ˈwɔːɾɚ/', ''], ['better', '/ˈbeɾɚ/', ''], ['city', '/ˈsɪɾi/', ''], ['butter', '/ˈbʌɾɚ/', ''], ['got it', '/ˈɡɑːɾɪt/', ''], ['a lot of', '/ə ˈlɑːɾəv/', '']] },
      { title: 'Glottal stop (British)', sounds: '/ʔ/', points: ['In many British accents /t/ becomes a glottal stop /ʔ/: a tiny stop in the throat.', 'Common before another consonant or at the end: "football" → "foo\'ball".', 'Say /t/ clearly in careful speech or exams.'], tip: 'Cough silently: that stop is /ʔ/.', items: [['button', '/ˈbʌʔn/', ''], ['bottle', '/ˈbɒʔl/', ''], ['football', '/ˈfʊʔbɔːl/', ''], ['what time', '/wɒʔ ˈtaɪm/', ''], ['not now', '/nɒʔ ˈnaʊ/', ''], ['get back', '/ɡeʔ ˈbæk/', '']] },
      { title: 'British vs American', sounds: 'UK / US', points: ['British and American English differ in vowels, /r/ and /t/.', 'American: /r/ is always pronounced (car /kɑːr/). British: /r/ only before a vowel.', 'Both are correct: choose one and be consistent.'], tip: 'Pick one accent as your model and keep it.', items: [["can't", '/kɑːnt/', 'UK'], ["can't", '/kænt/', 'US'], ['tomato', '/təˈmɑːtəʊ/', 'UK'], ['tomato', '/təˈmeɪɾoʊ/', 'US'], ['schedule', '/ˈʃedjuːl/', 'UK'], ['schedule', '/ˈskedʒuːl/', 'US']] },
      { title: 'Syllabic consonants', sounds: '/l/ /n/', points: ['/l/ and /n/ can be a syllable on their own: bottle /ˈbɒtl/.', 'There is no vowel before them: not "bot-ul", but "bo-tl".', 'The tongue stays touching the ridge behind the teeth.'], tip: 'After /t/ or /d/ keep your tongue there and release the air.', items: [['bottle', '/ˈbɒtl/', ''], ['button', '/ˈbʌtn/', ''], ['little', '/ˈlɪtl/', ''], ["didn't", '/ˈdɪdnt/', ''], ['middle', '/ˈmɪdl/', ''], ['listen', '/ˈlɪsn/', '']] },
    ],
    practice: [
      q('"better" in American English sounds like:', ['bedder', 'bet-ter'], 0), q('"city" sounds like:', ['siddy', 'sit-ty'], 0), q('"a lot of" sounds like:', ['a lodda', 'a lot of'], 0),
      q('A glottal stop is made in the:', ['throat', 'lips'], 0), q('"button" in London English sounds like:', ["bu'n", 'but-ton'], 0), q('Use /ʔ/ mainly to:', ['understand fast British speech', 'speak in exams'], 0),
      q('In the US "car" is:', ['/kɑːr/', '/kɑː/'], 0), q('UK "tomato" is:', ['/təˈmɑːtəʊ/', '/təˈmeɪɾoʊ/'], 0), q('US "schedule" starts with:', ['/sk/', '/ʃ/'], 0),
      q('"bottle" final sound:', ['/l/ (no vowel)', '/əl/'], 0), q('"button" final sound:', ['/n/ (no vowel)', '/ən/'], 0), q('"listen" has how many syllables?', ['2', '3'], 0),
    ],
    readAloud: ['I got a better bottle of water in the city.', 'What time did you get back? Not now, but later.', "I can't eat a tomato, but my friend can.", 'A little button is in the middle of my bottle.'],
    discuss: ['Which accent do you find easier to understand? Why?', 'Which accent do you want to sound like? Why?', 'Do accents matter more for work or for friendship?', 'Which words are different in your English class and in series you watch?'],
    game: { title: 'Accent Switch!', steps: ['Work in pairs. Student A says a word in British English: "water" /ˈwɔːtə/.', 'Student B says it in American English: "wader" /ˈwɔːɾɚ/.', "Switch with: better, city, tomato, schedule, can't."] },
    homework: ['Record a voice note (90 seconds).', 'Say 5 words in British and American English.', "Describe your day using syllabic consonants: bottle, little, didn't."],
  },
  {
    n: 12, level: 'Upper 3', cefr: 'C1', title: 'Intonation for Meaning',
    intro: 'Use attitude intonation, fall-rise, discourse pitch, and weak pronouns in fast speech.',
    warmUp: ['Say "Fine." in three moods: happy, annoyed, tired. How does your voice change?', 'Why can the same words sound polite or rude?'],
    rules: [
      { title: 'Attitude intonation', sounds: 'tone shows feeling', points: ['Intonation shows attitude, not only grammar.', 'Wide, high pitch = interest, surprise, friendliness.', 'Low, flat or narrow pitch = boredom, anger or distance.'], tip: 'Smile while you speak: your pitch rises naturally.', items: [['Really?', '', 'surprise ↗'], ['Really?', '', 'bored ↘'], ['Thanks.', '', 'warm ↗'], ['Thanks.', '', 'cold ↘'], ['Oh.', '', 'shock ↗'], ['Oh.', '', 'okay ↘']] },
      { title: 'Fall-rise tone', sounds: '↘↗ doubt and politeness', points: ['Fall-rise ↘↗ shows doubt, politeness or "but…".', '"I\'d LOVE to, but…" = I cannot.', 'Use it to soften disagreement or refusals.'], tip: 'Say "Well…" with a fall and a rise: it shows hesitation.', items: [["I'd love to,", '', '↘↗ but…'], ["It's OK,", '', '↘↗ but…'], ['Maybe.', '', '↘↗ unsure'], ['I think so.', '', '↘↗ not sure'], ['Not bad.', '', '↘↗ polite'], ['Well…', '', '↘↗ hesitate']] },
      { title: 'Discourse intonation', sounds: 'new vs given information', points: ['New information gets higher pitch and stress; known information is low.', 'Start a new topic with a higher pitch (a "pitch reset").', 'Lower your pitch at the end of a topic to show you have finished.'], tip: 'Think of your voice as a map: high = new, low = known.', items: [['New information', '', 'high pitch'], ['Given information', '', 'low pitch'], ['Start of topic', '', 'pitch up'], ['End of topic', '', 'pitch down'], ['Contrast', '', 'extra high'], ['Checking', '', 'rising']] },
      { title: 'Weak pronouns & H-dropping', sounds: "him → 'im  her → 'er", points: ['Weak pronouns lose /h/ in connected speech: him → "im", her → "er".', '"Tell him" sounds like "tell-im".', 'Also: have → /əv/, and → /ən/, of → /əv/.'], tip: 'In fast speech the /h/ is the first sound to go.', items: [['tell him', '/ˈtel ɪm/', ''], ['give her', '/ˈɡɪv ə/', ''], ['ask him', '/ˈɑːsk ɪm/', ''], ['did he', '/ˈdɪd i/', ''], ['have you', '/əv ju/', ''], ['from her', '/frəm ə/', '']] },
    ],
    practice: [
      q('A wide high pitch usually shows:', ['interest', 'boredom'], 0), q('"Fine." with low flat pitch sounds:', ['upset', 'happy'], 0), q('A warm "Thanks" uses:', ['rising pitch', 'flat low pitch'], 0),
      q('Fall-rise often signals:', ['doubt / reservation', 'final certainty'], 0), q('"It\'s OK ↘↗" suggests:', ['a problem follows', 'everything is perfect'], 0), q('To refuse politely use:', ['fall-rise', 'flat intonation'], 0),
      q('New information is usually:', ['higher pitch', 'lower pitch'], 0), q('A pitch reset shows:', ['a new topic', 'the end of a speech'], 0), q('Given (known) information is:', ['low and quick', 'high and loud'], 0),
      q('"tell him" sounds like:', ['tell-im', 'tell-him'], 0), q('"give her" sounds like:', ['give-er', 'give-her'], 0), q('Pronouns in fast speech are usually:', ['weak and short', 'strong and loud'], 0),
    ],
    readAloud: ['Really? I thought it was finished.', "I'd love to join you, but I have a deadline.", 'Tell him I gave her the key.', "Well, that's an interesting idea, but let me think about it."],
    discuss: ['When does your tone matter more than your words?', 'How do you refuse politely in English and in Arabic?', 'Which intonation patterns sound unfriendly to you?', 'How do you use pitch to sound confident?'],
    game: { title: 'Same Words, Different Meaning!', steps: ['Work in pairs. Student A says one short phrase with an attitude: "Fine." / "Really?".', 'Student B guesses the feeling: happy, bored, angry, polite.', 'Switch roles and try new phrases.'] },
    homework: ['Record a voice note (90 seconds).', 'Say 3 phrases in 2 different attitudes each.', 'Say 3 sentences with weak pronouns: tell him, give her, ask him.'],
  },
];

/** Matches a lab to a level by its title (E1, Pre 1, Inter 2, Upper 3…), spaces and case ignored. */
export function labForLevel(levelTitle?: string): PronunciationLab | undefined {
  const key = String(levelTitle ?? '').toLowerCase().replace(/\s+/g, '');
  return PRONUNCIATION_LABS.find((lab) => lab.level.toLowerCase().replace(/\s+/g, '') === key);
}

/** One piece of a level's lab, shown inside one session's "Pronunciation" tab. */
export type LabPart = { kind: 'rule'; rule: number } | { kind: 'read' } | { kind: 'discuss' } | { kind: 'homework' };
const LAB_PARTS: LabPart[] = [
  { kind: 'rule', rule: 0 }, { kind: 'rule', rule: 1 }, { kind: 'rule', rule: 2 }, { kind: 'rule', rule: 3 },
  { kind: 'read' }, { kind: 'discuss' }, { kind: 'homework' },
];

/** Splits the level's lab across its sessions in order: the 4 rules first, then read aloud, discussion and homework.
 *  `index` is the session's 0-based position in the level, `total` the number of sessions in the level. */
export function labPartsForSession(index: number, total: number): LabPart[] {
  if (total < 1 || index < 0 || index >= total) return [];
  const n = LAB_PARTS.length;
  const start = Math.floor((index * n) / total);
  const end = Math.max(start + 1, Math.floor(((index + 1) * n) / total));
  return LAB_PARTS.slice(Math.min(start, n - 1), Math.min(end, n));
}

/** Simple Egyptian-Arabic explanation and trick for every rule, by lab number then rule order: [الفكرة, الحيلة]. */
export const LAB_ARABIC: Record<number, { intro: string; rules: [string, string][] }> = {
  1: { intro: 'المعمل ده بيعلّمك إن الإنجليزي بيتسمع غير ما بيتكتب، وبيبدأ معاك بأهم الأصوات اللي المصريين بيلخبطوا فيها.', rules: [
    ['الإنجليزي فيه ٢٦ حرف بس حوالي ٤٤ صوت. يعني الحرف الواحد ممكن يتنطق بكذا شكل، وساعات حرف بيتكتب ومبيتنطقش خالص زي الـ k في knife.', 'متقراش الكلمة حرف حرف. اسمعها الأول وقلّد اللي سمعته.'],
    ['الـ vowel صوت الهوا بيخرج فيه بحرية (زي آ، إ، أُ). الـ consonant الهوا بيتقفل أو بيتزنق (زي ب، ت، س). وكل مقطع في الكلمة لازم يكون فيه vowel.', 'حط إيدك قدام بقك: الـ vowel بيطلع ناعم ومفتوح.'],
    ['/ɪ/ صوت "إ" قصير ومريح زي ship، و/iː/ صوت "إي" طويل بابتسامة زي sheep. الفرق في الطول بيغيّر معنى الكلمة خالص.', 'في الطويلة ابتسم ومطّ الصوت، وفي القصيرة سيب شفايفك مرتاحة.'],
    ['مفيش "پ" في العربي، فبنقول ben بدل pen. الـ /p/ هوا بس من غير صوت من الزور، والـ /b/ زورك بيتهز.', 'امسك ورقة قدام بقك: مع /p/ الورقة تتحرك، مع /b/ لأ.'],
  ] },
  2: { intro: 'هنا أصوات صغيرة لو قلتها غلط الكلمة بتبقى كلمة تانية خالص، زي very و ferry.', rules: [
    ['/f/ و/v/ نفس مكان البق: سنانك اللي فوق على شفتك اللي تحت. الفرق إن /v/ زورك بيتهز، و/f/ هوا بس. very غير ferry.', 'حط إيدك على زورك وقول ڤ: لازم تحس برعشة.'],
    ['/ʊ/ صوت "أُ" قصير وشفايفك مرتاحة زي full، و/uː/ صوت "أوو" طويل وشفايفك مدوّرة لقدام زي fool.', 'في الطويلة اعمل بشفايفك دايرة صغيرة كإنك بتبوّس.'],
    ['الـ s اللي في آخر الجمع أو الفعل ليها ٣ أصوات: "س" بعد p, t, k, f زي cats، و"ز" بعد الأصوات المهتزة زي dogs، و"إز" بعد s, sh, ch زي buses.', 'نفس القاعدة بالظبط مع he / she / it: works، plays، watches.'],
    ['فيه حروف بتتكتب ومبتتنطقش: الـ k قبل n زي know، والـ w قبل r زي write، والـ b بعد m زي comb، والـ t في listen، والـ h في hour.', 'احفظ الكلمات دي كلمة كلمة، ولوّن الحرف الساكت بلون مختلف في كشكولك.'],
  ] },
  3: { intro: 'المعمل ده عن نهايات الكلمات، وصوت الـ th، وإزاي تقسّم الكلمة لمقاطع.', rules: [
    ['الـ ed في الماضي ليها ٣ أصوات: "ت" بعد p, k, f, s, sh, ch زي worked، و"د" بعد الأصوات المهتزة زي played، و"إد" بعد t أو d زي wanted.', 'بس "إد" هي اللي بتزوّد مقطع: want-ed. الباقي بيتنطق كله مقطع واحد: worked = وُرْكت.'],
    ['الـ th ليها صوتين: /θ/ زي "ث" في think، و/ð/ زي "ذ" في this. متقولهاش "س" أو "ت" أو "ز" أو "د".', 'طلّع طرف لسانك بين سنانك شوية وانفخ هوا.'],
    ['/æ/ صوت مفتوح أوي زي "آ" بين الـ a والـ e، زي bad وman. و/e/ صوت "إ" أصغر زي bed وmen. المصريين بيقولوا الاتنين زي بعض.', 'في /æ/ افتح بقك كإنك بتتاوب، وفي /e/ ابتسم ابتسامة صغيرة.'],
    ['المقطع (syllable) هو حتة من الكلمة فيها صوت vowel واحد. book مقطع واحد، ta-ble مقطعين، ba-na-na ٣ مقاطع.', 'سقّف بإيدك مع كل مقطع وإنت بتقول الكلمة.'],
  ] },
  4: { intro: 'هنا هتتعلّم صوت الـ ng، والفرق بين r وl، وتبدأ تعرف فين الضغط في الكلمة.', rules: [
    ['/ŋ/ هو صوت النون اللي بيطلع من مناخيرك ومن ورا البق، زي sing. متزوّدش "ج" في الآخر: sing مش "سينج". أما /n/ فهي النون العادية بطرف اللسان.', 'قول sing وخلّي لسانك ورا، ومتقفلش بـ "ج".'],
    ['في /r/ الإنجليزي لسانك بيتلف لورا ومش بيلمس سقف بقك، ومش بنرعّشه زي الراء العربي. في /l/ طرف لسانك بيلمس اللثة ورا سنانك اللي فوق.', 'مع /l/ حس بلسانك وهو بيلمس فوق، ومع /r/ مفيش حاجة بتلمس.'],
    ['في الكلمات اللي ليها مقطعين: الأسماء والصفات الضغط على أول مقطع (TAble). الأفعال الضغط على تاني مقطع (reLAX). المقطع المضغوط أطول وأعلى.', 'خبّط على الترابيزة وإنت بتقول المقطع المضغوط.'],
    ['أرقام teen الضغط على آخرها وفيها "إي" طويلة: thirTEEN. أرقام ty الضغط على أولها: THIRty. فلو ضغطت غلط ١٣ هتتسمع ٣٠.', 'اسمع الـ "تيين" الطويلة في الآخر: هي اللي بتقولك إنها teen.'],
  ] },
  5: { intro: 'هنا أصوات ش وتش وچ، والـ e الساكتة اللي بتغيّر صوت الكلمة، وحروف ساكتة جديدة.', rules: [
    ['/ʃ/ صوت "ش" ناعم وطويل زي ship. /tʃ/ صوت "تش" بيبدأ بوقفة صغيرة وبعدين يطلع زي chip. ship غير chip.', 'في "تش" اقفل الهوا بلسانك لحظة وبعدين سيبه.'],
    ['/dʒ/ صوت "ج" المعطّشة زي job. /ʒ/ صوت "چ" ناعم من غير وقفة زي vision وmeasure.', '/ʒ/ هي نفس "ش" بس بزورك بيتهز.'],
    ['الـ e الساكتة في آخر الكلمة بتخلّي الـ vowel اللي قبلها تتنطق زي اسمها: hat ← hate، kit ← kite، hop ← hope.', 'غطّي الـ e بصباعك: الكلمة بترجع لصوتها القصير.'],
    ['حروف ساكتة كمان: الـ gh في night وdaughter، والـ t في castle، والـ p في psychology وreceipt، والـ s في island.', 'قول الكلمة ببطء، وبعدين قولها تاني من غير الحرف الساكت.'],
  ] },
  6: { intro: 'المعمل ده عن أكتر صوت بيتقال في الإنجليزي (الـ schwa)، وإزاي الكلمات الصغيرة بتتقال ضعيفة.', rules: [
    ['الـ schwa /ə/ صوت "أَ" قصير وضعيف جداً، والبق فيه مرتاح خالص. بييجي في المقاطع اللي مش مضغوطة: about = أَباوت، teacher = تيتشَر.', 'قول "إه" بسرعة وبصوت واطي، من غير ما تحرّك بقك.'],
    ['كلمات كتير زي record وpresent بتبقى اسم وفعل. الاسم الضغط على أوله: a REcord. الفعل الضغط على آخره: to reCORD.', 'افتكر: a PREsent هدية، وto preSENT يعني تقدّم عرض.'],
    ['الكلمات الصغيرة زي to وfor وand وof بتتقال بسرعة وضعيفة: to = تَ، for = فَر، and = أَن. "cup of tea" تتسمع "كاپ أَڤ تي".', 'متضغطش على الكلمات الصغيرة: قول "I WANT to GO" مش "I want TO go".'],
    ['لو كلمتين بقوا حاجة واحدة (compound) الضغط على الأولى: GREENhouse يعني صوبة زرع. لو صفة + اسم الضغط على الاسم: green HOUSE يعني بيت لونه أخضر.', 'الضغط هنا بيغيّر المعنى مش الصوت بس.'],
  ] },
  7: { intro: 'هنا هتبدأ تتكلم بإيقاع زي الـ native: تضغط على الكلمات المهمة وتوصّل الكلام ببعضه.', rules: [
    ['في الجملة بنضغط على الكلمات اللي فيها المعنى (أسماء، أفعال، صفات)، والكلمات الصغيرة (the, a, is, to) بنقولها بسرعة وضعيفة: "I WANT to BUY a NEW PHONE".', 'خبّط على الترابيزة مع الكلمات المضغوطة، هتحس بالإيقاع لوحده.'],
    ['لو كلمة خلصت بحرف ساكن واللي بعدها بدأت بحرف متحرك، بنوصلهم كإنهم كلمة واحدة: turn off تتسمع "تُرنوف"، وpick it up تتسمع "پيكيتاپ". متقفش بين الكلمتين.', 'قول الجملة كلها كإنها كلمة واحدة طويلة.'],
    ['آخر الكلمة tion بيتنطق "شَن": station = ستيشَن. وsion بعد حرف متحرك بيتنطق "چَن": decision = ديسيچَن. والضغط دايماً على المقطع اللي قبلها: inforMAtion.', 'عمرك ما تقول "تيون". قول "شَن".'],
    ['/ɜː/ صوت "أِر" محايد ومريح زي shirt وwork. /ɔː/ صوت "أوو" بشفايف مدوّرة زي short وwalk. الاتنين طويلين. work غير walk.', 'دوّر شفايفك في /ɔː/، وسيبها مرتاحة في /ɜː/.'],
  ] },
  8: { intro: 'المعمل ده عن نغمة الصوت (intonation): إمتى صوتك ينزل وإمتى يطلع، وده بيغيّر المعنى.', rules: [
    ['الصوت بينزل ↘ في الجمل العادية، وأسئلة What/Where، والأوامر. النزول معناه إنك خلصت ومتأكد: "I live in CAIro ↘".', 'نزّل إيدك مع صوتك وإنت بتقول آخر كلمة.'],
    ['الصوت بيطلع ↗ في أسئلة yes/no زي "Are you ready? ↗"، وفي الليستة: "tea ↗، coffee ↗ and milk ↘". الطلوع معناه سؤال أو "لسه فيه كلام".', 'طلّع إيدك لفوق مع صوتك.'],
    ['في الـ question tag لو صوتك نزل ↘ يبقى إنت متأكد وعايز الموافقة: "Nice day, isn\'t it? ↘". لو طلع ↗ يبقى بتسأل بجد. والجملة المثبتة ليها tag منفي والعكس.', 'اسأل نفسك: أنا عارف الإجابة؟ لو آه نزّل صوتك، لو لأ طلّعه.'],
    ['لو كلمة خلصت بـ vowel واللي بعدها بدأت بـ vowel، بنحط صوت صغير يوصلهم: I am تتسمع "آي-يام"، go on تتسمع "جو-وون"، far away تتسمع "فا-را-واي".', 'الصوت الصغير ده بيخلّي كلامك يمشي زي المية من غير وقفات.'],
  ] },
  9: { intro: 'هنا هتفهم ليه الـ native بيتكلم بسرعة وكلامه بيتسمع غير المكتوب: أصوات بتقع وأصوات بتتغيّر.', rules: [
    ['في الكلام السريع الـ t والـ d بيقعوا لو جم بين حرفين ساكنين: next day تتسمع "نِكس داي"، last night تتسمع "لاس نايت"، friends تتسمع "فرِنز".', 'متدوّرش على الصوت اللي وقع، اسمع الكلام زي ما هو.'],
    ['الأصوات بتتغيّر عشان تشبه اللي بعدها: ten people تتسمع "تِم پيپل"، وdid you تتسمع "ديچو"، وdon\'t you تتسمع "دونتشو".', 'قول did you بسرعة كذا مرة، هتلاقي نفسك قلت "ديچو" لوحدك.'],
    ['can قبل الفعل بتتقال ضعيفة "كَن": I can swim. أما can\'t فقوية وطويلة "كانت". عشان كده اسمع طول الصوت والضغط عشان تفرّق بينهم.', 'في الرد القصير can بتبقى قوية: "Yes, I can".'],
    ['الـ native في الكلام العادي بيختصر: gonna = going to، wanna = want to، gotta = got to، kinda = kind of، lemme = let me.', 'اتعلّم تسمعهم الأول، واستخدمهم بعدين مع صحابك بس، مش في الكتابة أو الكلام الرسمي.'],
  ] },
  10: { intro: 'المعمل ده عن الضغط اللي بيتنقل، وإيقاع الإنجليزي، وإزاي تقسّم كلامك لحتت مفهومة.', rules: [
    ['لما تزوّد نهاية للكلمة الضغط ممكن يتنقل: PHOtograph ← phoTOgraphy ← photoGRAPHic. ومع ic وity الضغط دايماً على المقطع اللي قبلها: econOMic.', 'وإنت بتحفظ كلمة جديدة احفظ مكان الضغط معاها.'],
    ['الإنجليزي ماشي على إيقاع ثابت: المقاطع المضغوطة بتيجي على مسافات متساوية، والباقي بيتزنق بينهم. "CATS eat FISH" و"The CATS are EATing FISH" بياخدوا نفس الوقت تقريباً.', 'خبّط إيقاع ثابت ودخّل الكلام بين الخبطات.'],
    ['بنقسّم الكلام لحتت صغيرة (٣ لـ ٥ كلمات) ونقف وقفة خفيفة بعد كل حتة: "After work, / I go to the gym". آخر كلمة مهمة في الحتة بتاخد الضغط.', 'وإنت بتقرا حط شرطة / بالقلم بعد كل حتة.'],
    ['بتضغط على الكلمة اللي عايز تصحّحها أو تبرزها، والمعنى بيتغيّر: "I like TEA" يعني مش قهوة، و"I LIKE tea" يعني مش بكرهه.', 'اختار الكلمة الجديدة أو المختلفة واضغط عليها هي بس.'],
  ] },
  11: { intro: 'هنا هتفهم الفرق بين النطق الأمريكي والبريطاني عشان تفهم الاتنين.', rules: [
    ['في الأمريكي الـ t بين حرفين متحركين بتتقلب "د" خفيفة: water تتسمع "ووتَر" بـ "د" خفيفة، وbetter تتسمع "بِدَر"، وcity تتسمع "سيدي".', 'لسانك بيخبط خبطة واحدة سريعة ورا سنانك اللي فوق.'],
    ['في بريطانيا كتير بيقلبوا الـ t لوقفة صغيرة في الزور: football تتسمع "فو\'بول"، وbutton تتسمع "با\'ن".', 'اعمل كإنك بتكح من غير صوت: الوقفة دي هي الصوت. بس في الامتحانات قول الـ t واضحة.'],
    ['الأمريكي بينطق الـ r دايماً (car = "كار")، والبريطاني بينطقها بس لو بعدها حرف متحرك (car = "كا"). وكمان كلمات زي tomato وschedule بتتقال مختلف.', 'الاتنين صح. اختار لهجة واحدة وامشي عليها.'],
    ['الـ l والـ n ممكن يبقوا مقطع لوحدهم من غير vowel قبلهم: bottle تتسمع "بوتْل" مش "بوتول"، وbutton تتسمع "باتْن".', 'بعد الـ t أو الـ d خلّي لسانك مكانه وطلّع الهوا.'],
  ] },
  12: { intro: 'آخر معمل: إزاي نغمة صوتك بتوصّل مشاعرك ومعناك، مش الكلام بس.', rules: [
    ['نغمة صوتك بتبيّن إحساسك: صوت عالي ومتنوّع يعني اهتمام ومفاجأة وود، وصوت واطي ومسطّح يعني ملل أو زعل أو برود. نفس كلمة "Really?" ممكن تبقى مفاجأة أو ملل.', 'ابتسم وإنت بتتكلم: صوتك هيطلع لوحده.'],
    ['النغمة اللي بتنزل وبعدين تطلع ↘↗ معناها شك أو أدب أو "بس…": "I\'d LOVE to, but…" يعني مش هقدر. بتستخدمها عشان ترفض أو تعترض بلطف.', 'قول "Well…" بنزلة وبعدين طلعة: هتحس بالتردد.'],
    ['المعلومة الجديدة بتاخد صوت أعلى وضغط، والمعلومة المعروفة صوتها واطي. وإنت بتبدأ موضوع جديد ارفع صوتك، ولما تخلّصه نزّله.', 'اعتبر صوتك خريطة: فوق = جديد، تحت = معروف.'],
    ['في الكلام السريع الضماير الصغيرة بيقع منها الـ h: him تتسمع "إم"، وher تتسمع "إر". "Tell him" تتسمع "تِليم". وكمان have = "أَڤ"، and = "أَن".', 'في الكلام السريع الـ h هي أول صوت بيقع.'],
  ] },
};
