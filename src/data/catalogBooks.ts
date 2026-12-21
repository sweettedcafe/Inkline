import { BookRecord, CollectionRecord, HighlightRecord } from '../types';

export const PRELOADED_BOOKS: BookRecord[] = [
  {
    id: 'book_noli_me_tangere',
    title: 'Noli Me Tángere',
    author: 'José Rizal',
    publicationYear: '1887',
    category: 'Philippine Literature',
    coverUrl: '/src/assets/images/cover_noli_1797849489684.jpg',
    description:
      'Translated by Charles Derbyshire (1912). Selected public-domain chapters exploring memory, courage, education, and quiet dignity in nineteenth-century Philippines.',
    totalChapters: 4,
    completedChapters: 1,
    totalPages: 8,
    currentPage: 3,
    currentChapterIndex: 1,
    bookmarkPage: 3,
    bookmarkChapterIndex: 1,
    bookmarkRowIndex: 1,
    status: 'reading',
    isPreloaded: true,
    sourceType: 'catalog',
    fileName: 'noli-me-tangere-public-domain.pdf',
    chapters: [
      {
        index: 0,
        title: 'Chapter 1: A Social Gathering',
        startPage: 1,
        endPage: 2,
        pages: [
          {
            pageNumber: 1,
            rows: [
              'Toward the end of October, Don Santiago de los Santos, popularly known as Capitan Tiago, was giving a dinner.',
              'Although, contrary to his usual custom, he had announced it only that afternoon, it was already the sole topic of conversation in Binondo and adjacent districts.',
              'The house stood along Calle Anloague, beside a branch of the Pasig River, where lanterns glowed softly against capiz-shell windows.',
              'Neighbors paused beneath the eaves to listen to the tuning of violins and the quiet murmur of guests ascending the broad mahogany staircase.',
              'In the sala, wide mirrors reflected chandeliers whose warm light softened the timber walls and painted floral moldings.',
              'Conversation drifted effortlessly between the latest news from Manila, harvests across the provinces, and the arrival of a young traveler from Europe.',
            ],
          },
          {
            pageNumber: 2,
            rows: [
              'Men of letters, merchants, and parish officials stood in small circles, weighing their words as carefully as they guarded their pride.',
              'A society reveals its deepest fears not in its public proclamations, but in the quiet silences that follow an honest question.',
              'Even amidst music and porcelain tea cups, a watchful eye could trace the delicate distance between affection and custom.',
              'Evening breezes entered freely through the ventanillas, carrying the faint scent of sampaguita blossoms and damp river stone.',
              'No one yet spoke the name that would soon reshape the room, yet the anticipation hung softly over every conversation.',
            ],
          },
        ],
      },
      {
        index: 1,
        title: 'Chapter 2: Crisostomo Ibarra',
        startPage: 3,
        endPage: 4,
        pages: [
          {
            pageNumber: 3,
            rows: [
              'I have not come to complain, nor to repeat old sorrows; I have returned because I love my country as a son loves the place of his childhood.',
              'Years spent abroad taught me how vast the world is, yet every distance only sharpened the memory of our own hills and rivers.',
              'I have noticed that the prosperity or misery of each people is in direct proportion to its liberties or its prejudices.',
              'And therefore to the sacrifices or the selfishness of its forefathers, whose quiet choices still shape the lives we inherit today.',
              'Progress begins the moment a people learn to see clearly without losing compassion for those who are still waking up.',
              'To honor our past is not to stand frozen inside it, but to carry its truest light forward into the morning.',
            ],
          },
          {
            pageNumber: 4,
            rows: [
              'Ibarra greeted each guest with calm restraint, offering his hand even when hesitation lingered in the eyes before him.',
              'In an unfamiliar room, genuine courtesy is both a shield and a bridge between minds shaped by different histories.',
              'He listened longer than he spoke, taking note of small kindnesses and unspoken cautions alike.',
              'When asked about the greatest lesson of his travels, he answered simply that wisdom grows wherever citizens are allowed to ask why.',
              'Outside, the bell of Binondo struck the hour, echoing gently over dark rooftops and quiet boats.',
            ],
          },
        ],
      },
      {
        index: 2,
        title: 'Chapter 3: The Schoolhouse Dream',
        startPage: 5,
        endPage: 6,
        pages: [
          {
            pageNumber: 5,
            rows: [
              'I wish to raise a school where children learn not out of fear of the rod, but out of wonder for the world around them.',
              'Let the classroom stand open to sunlight and fresh air, filled with laughter, maps, and books that speak plainly to young hearts.',
              'I die without seeing the dawn brighten over my native land; you who have it to see, welcome it and forget not those who have fallen during the night.',
              'An education built only upon memory yields obedience; an education built upon understanding yields freedom.',
              'What is built in patience lasts longer than what is demanded in anger, even when the ground seems slow to soften.',
            ],
          },
          {
            pageNumber: 6,
            rows: [
              'Stone by stone, the foundation took shape beside a grove of ancient trees where sparrows gathered at daybreak.',
              'Workmen traded stories as they smoothed the mortar, proud to leave something sturdy for sons and daughters not yet grown.',
              'A teacher knows that true wealth cannot be locked inside a chest; it multiplies the instant it is shared with another mind.',
              'Hope, like a seed hidden beneath wet earth, asks only for time, light, and faithful tending.',
            ],
          },
        ],
      },
      {
        index: 3,
        title: 'Chapter 4: Reflections at Dusk',
        startPage: 7,
        endPage: 8,
        pages: [
          {
            pageNumber: 7,
            rows: [
              'There are no tyrants where there are no slaves, yet breaking invisible chains demands courage far gentler and stronger than fury.',
              'To love one’s homeland honestly is to celebrate its grace while refusing to look away from its wounds.',
              'Across the quiet lake, fishermen drew in their nets as amber clouds dissolved into indigo twilight.',
              'Each generation receives a lantern from the one before it; its task is to keep the flame steady against the wind.',
              'Memory preserves what matters long after noisy seasons have passed away into silence.',
            ],
          },
          {
            pageNumber: 8,
            rows: [
              'In the hush before dawn, letters folded carefully inside a wooden desk carry the voices of friends separated by sea and circumstance.',
              'Even a single faithful reader keeps a truth alive when the surrounding world prefers to forget.',
              'So turn the page slowly, keep watch over your conscience, and let your words remain honest and kind.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'book_meditations',
    title: 'Meditations',
    author: 'Marcus Aurelius',
    publicationYear: '180 CE',
    category: 'Philosophy',
    coverUrl: '/src/assets/images/cover_meditations_1797849489516.jpg',
    description:
      'Private Stoic reflections written by Roman Emperor Marcus Aurelius (George Long public-domain translation). Grounding passages on clarity, resilience, and self-command.',
    totalChapters: 4,
    completedChapters: 2,
    totalPages: 8,
    currentPage: 5,
    currentChapterIndex: 2,
    bookmarkPage: 5,
    bookmarkChapterIndex: 2,
    bookmarkRowIndex: 0,
    status: 'reading',
    isPreloaded: true,
    sourceType: 'catalog',
    fileName: 'meditations-marcus-aurelius.pdf',
    chapters: [
      {
        index: 0,
        title: 'Book II: On Morning Readiness',
        startPage: 1,
        endPage: 2,
        pages: [
          {
            pageNumber: 1,
            rows: [
              'Begin the morning by saying to thyself, I shall meet with the busybody, the ungrateful, arrogant, deceitful, envious, unsocial.',
              'All these things happen to them by reason of their ignorance of what is good and evil.',
              'Neither can I be angry with my kinsman, nor hate him; for we are made for cooperation, like feet, like hands, like eyelids.',
              'To act against one another then is contrary to nature; and it is acting against one another to be vexed and to turn away.',
              'Do every act of your life as though it were the very last act of your life, free from all carelessness and passion.',
            ],
          },
          {
            pageNumber: 2,
            rows: [
              'Time is like a river made up of the events which happen, and a violent stream; for as soon as a thing has been seen, it is carried away.',
              'Waste no more time arguing about what a good man should be. Be one.',
              'No one can lose either the past or the future — for what a man has not, how can any one take this from him?',
              'Remember that man lives only in the present, in this fleeting instant; all the rest of his life is either past or uncertain.',
            ],
          },
        ],
      },
      {
        index: 1,
        title: 'Book IV: The Inner Citadel',
        startPage: 3,
        endPage: 4,
        pages: [
          {
            pageNumber: 3,
            rows: [
              'You have power over your mind — not outside events. Realize this, and you will find strength.',
              'Men seek retreats for themselves, houses in the country, sea-shores, and mountains; yet it is in your power whenever you choose to retire into yourself.',
              'Nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul.',
              'Constantly then give to thyself this retreat, and renew thyself; let your principles be brief and fundamental.',
              'The universe is transformation: our life is what our thoughts make it.',
            ],
          },
          {
            pageNumber: 4,
            rows: [
              'Take away your opinion, and then there is taken away the complaint, “I have been harmed.” Take away the complaint, and the harm is gone.',
              'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.',
              'Do not act as if you were going to live ten thousand years. Death hangs over you. While you live, while it is in your power, be good.',
              'How much trouble he avoids who does not look to see what his neighbor says or does or thinks, but only to what he does himself.',
            ],
          },
        ],
      },
      {
        index: 2,
        title: 'Book V: Rising to Your Duty',
        startPage: 5,
        endPage: 6,
        pages: [
          {
            pageNumber: 5,
            rows: [
              'In the morning when you rise unwillingly, let this thought be present: I am rising to the work of a human being.',
              'Why then am I dissatisfied if I am going to do the things for which I exist and for which I was brought into the world?',
              'The impediment to action advances action. What stands in the way becomes the way.',
              'Such as are your habitual thoughts, such also will be the character of your mind; for the soul is dyed by the thoughts.',
              'Dye it then with a continuous series of such thoughts as these: wherever a man can live, he can also live well.',
            ],
          },
          {
            pageNumber: 6,
            rows: [
              'If you are distressed by anything external, the pain is not due to the thing itself, but to your estimate of it; and this you have the power to revoke at any moment.',
              'Look within. Within is the fountain of good, and it will ever bubble up, if you will ever dig.',
              'Nothing happens to any man which he is not formed by nature to bear.',
              'Remember how often you have postponed these things, and received an opportunity from the gods, and yet have not used it.',
            ],
          },
        ],
      },
      {
        index: 3,
        title: 'Book VIII: Steady Perception',
        startPage: 7,
        endPage: 8,
        pages: [
          {
            pageNumber: 7,
            rows: [
              'It is in your power to live free from all compulsion in the greatest tranquility of mind, even if all the world cry out against you as much as they choose.',
              'Observe always that everything is the result of change, and get used to thinking that there is nothing Nature loves so well as to change existing forms.',
              'You can always pass your life in an equable flow of happiness, if you can go by the right way, and think and act in the right way.',
              'Everything is right for me which is right for you, O Universe. Nothing for me is too early nor too late which comes in due time for you.',
            ],
          },
          {
            pageNumber: 8,
            rows: [
              'Receive without pride, let go without clinging.',
              'Do not wander any more, for neither are you likely to read your own memoirs, nor the acts of the ancient Romans and Hellenes.',
              'Hasten then to the end which you have before you, and throwing away idle hopes, come to your own aid, while it is in your power.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'book_art_of_war',
    title: 'The Art of War',
    author: 'Sun Tzu',
    publicationYear: '5th c. BCE',
    category: 'Strategy',
    coverUrl: '/src/assets/images/cover_art_of_war_1797849489487.jpg',
    description:
      'Translated by Lionel Giles (1910). Timeless aphorisms on preparation, clarity of judgment, adaptability, and winning without needless conflict.',
    totalChapters: 3,
    completedChapters: 3,
    totalPages: 6,
    currentPage: 6,
    currentChapterIndex: 2,
    bookmarkPage: 6,
    bookmarkChapterIndex: 2,
    bookmarkRowIndex: 2,
    status: 'completed',
    isPreloaded: true,
    sourceType: 'catalog',
    fileName: 'the-art-of-war-sun-tzu.pdf',
    chapters: [
      {
        index: 0,
        title: 'Chapter I: Laying Plans',
        startPage: 1,
        endPage: 2,
        pages: [
          {
            pageNumber: 1,
            rows: [
              'The art of war is of vital importance to the State. It is a matter of life and death, a road either to safety or to ruin.',
              'All warfare is based on deception. Hence, when able to attack, we must seem unable; when using our forces, we must seem inactive.',
              'The general who wins a battle makes many calculations in his temple ere the battle is fought.',
              'The general who loses a battle makes but few calculations beforehand.',
            ],
          },
          {
            pageNumber: 2,
            rows: [
              'Moral law causes the people to be in complete accord with their ruler, so that they will follow him regardless of their lives.',
              'Ponder and deliberate before you make a move. He will conquer who has learnt the artifice of deviation.',
              'In the midst of chaos, there is also opportunity.',
            ],
          },
        ],
      },
      {
        index: 1,
        title: 'Chapter III: Attack by Stratagem',
        startPage: 3,
        endPage: 4,
        pages: [
          {
            pageNumber: 3,
            rows: [
              'Supreme excellence consists of breaking the enemy’s resistance without fighting.',
              'If you know the enemy and know yourself, you need not fear the result of a hundred battles.',
              'If you know yourself but not the enemy, for every victory gained you will also suffer a defeat.',
              'Victorious warriors win first and then go to war, while defeated warriors go to war first and then seek to win.',
            ],
          },
          {
            pageNumber: 4,
            rows: [
              'He will win who knows when to fight and when not to fight.',
              'He will win who knows how to handle both superior and inferior forces.',
              'He will win whose army is animated by the same spirit throughout all its ranks.',
            ],
          },
        ],
      },
      {
        index: 2,
        title: 'Chapter VI: Weak Points and Strong',
        startPage: 5,
        endPage: 6,
        pages: [
          {
            pageNumber: 5,
            rows: [
              'Water shapes its course according to the nature of the ground over which it flows; the soldier works out his victory in relation to the foe whom he is facing.',
              'Therefore, just as water retains no constant shape, so in warfare there are no constant conditions.',
              'He who can modify his tactics in relation to his opponent and thereby succeed in winning may be called a heaven-born captain.',
              'Appear weak when you are strong, and strong when you are weak.',
            ],
          },
          {
            pageNumber: 6,
            rows: [
              'Let your plans be dark and impenetrable as night, and when you move, fall like a thunderbolt.',
              'Move not unless you see an advantage; use not your troops unless there is something to be gained.',
              'Anger may in time change to gladness; vexation may be succeeded by content. But a kingdom that has once been destroyed can never come again into being.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'book_pride_prejudice',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    publicationYear: '1813',
    category: 'Classic Fiction',
    coverUrl: '/src/assets/images/cover_pride_prejudice_1797849488001.jpg',
    description:
      'Jane Austen’s sharp, tender comedy of manners examining perception, humility, wit, and the slow unwinding of first impressions.',
    totalChapters: 3,
    completedChapters: 0,
    totalPages: 6,
    currentPage: 1,
    currentChapterIndex: 0,
    bookmarkPage: 1,
    bookmarkChapterIndex: 0,
    bookmarkRowIndex: 0,
    status: 'reading',
    isPreloaded: true,
    sourceType: 'catalog',
    fileName: 'pride-and-prejudice-jane-austen.pdf',
    chapters: [
      {
        index: 0,
        title: 'Chapter 1: First Truths',
        startPage: 1,
        endPage: 2,
        pages: [
          {
            pageNumber: 1,
            rows: [
              'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
              'However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families.',
              '“My dear Mr. Bennet,” said his lady to him one day, “have you heard that Netherfield Park is let at last?”',
              'Mr. Bennet replied that he had not. “But it is,” returned she; “for Mrs. Long has just been here, and she told me all about it.”',
            ],
          },
          {
            pageNumber: 2,
            rows: [
              'Mr. Bennet was so odd a mixture of quick parts, sarcastic humour, reserve, and caprice, that the experience of three-and-twenty years had been insufficient to make his wife understand his character.',
              'Her mind was less difficult to develop. She was a woman of mean understanding, little information, and uncertain temper.',
              'The business of her life was to get her daughters married; its solace was visiting and news.',
            ],
          },
        ],
      },
      {
        index: 1,
        title: 'Chapter 8: An Accomplished Mind',
        startPage: 3,
        endPage: 4,
        pages: [
          {
            pageNumber: 3,
            rows: [
              'I declare after all there is no enjoyment like reading! How much sooner one tires of any thing than of a book!',
              'When I have a house of my own, I shall be miserable if I have not an excellent library.',
              'A woman must have a thorough knowledge of music, singing, drawing, dancing, and the modern languages, to deserve the word.',
              '“All this she must possess,” added Darcy, “and to all this she must yet add something more substantial, in the improvement of her mind by extensive reading.”',
            ],
          },
          {
            pageNumber: 4,
            rows: [
              'I am no longer surprised at your knowing only six accomplished women. I rather wonder now at your knowing any.',
              'Vanity and pride are different things, though the words are often used synonymously. A person may be proud without being vain.',
              'Pride relates more to our opinion of ourselves, vanity to what we would have others think of us.',
            ],
          },
        ],
      },
      {
        index: 2,
        title: 'Chapter 36: Self-Discovery',
        startPage: 5,
        endPage: 6,
        pages: [
          {
            pageNumber: 5,
            rows: [
              'How despicably I have acted! I, who have prided myself on my discernment! I, who have valued myself on my abilities!',
              'Pleased with the preference of one, and offended by the neglect of the other, on the very beginning of our acquaintance, I have courted prepossession and ignorance.',
              'Till this moment I never knew myself.',
              'It is difficult to speak honestly to our own reflection, yet that single quiet hour alters every judgment that follows.',
            ],
          },
          {
            pageNumber: 6,
            rows: [
              'We are each of us wiser when we grant another person the room to grow beyond our first impression of them.',
              'Think only of the past as its remembrance gives you pleasure.',
              'And cherish the rare friendship where honesty and affection travel together.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'book_tao_te_ching',
    title: 'Tao Te Ching',
    author: 'Laozi',
    publicationYear: '4th c. BCE',
    category: 'Eastern Philosophy',
    coverUrl: '/src/assets/images/cover_tao_te_ching_1797849489085.jpg',
    description:
      'Translated by James Legge (1891). Contemplative verses on stillness, humility, effortless action, and living in harmony with the natural flow of life.',
    totalChapters: 3,
    completedChapters: 0,
    totalPages: 6,
    currentPage: 1,
    currentChapterIndex: 0,
    bookmarkPage: 1,
    bookmarkChapterIndex: 0,
    bookmarkRowIndex: 0,
    status: 'reading',
    isPreloaded: true,
    sourceType: 'catalog',
    fileName: 'tao-te-ching-laozi.pdf',
    chapters: [
      {
        index: 0,
        title: 'Verse 8: Like Water',
        startPage: 1,
        endPage: 2,
        pages: [
          {
            pageNumber: 1,
            rows: [
              'The highest excellence is like that of water. The excellence of water appears in its benefiting all things, and in its occupying, without striving to the contrary, the low place which all men dislike.',
              'Hence its way is near to that of the Tao.',
              'In dwelling, be close to the land. In meditation, go deep in the heart.',
              'In dealing with others, be gentle and kind. In speech, be true.',
            ],
          },
          {
            pageNumber: 2,
            rows: [
              'It is because every one under heaven recognizes beauty as beauty, that the idea of ugliness exists.',
              'Therefore the sage manages affairs without doing anything, and conveys his instructions without the use of speech.',
              'Nature does not hurry, yet everything is accomplished.',
            ],
          },
        ],
      },
      {
        index: 1,
        title: 'Verse 33: Knowing Oneself',
        startPage: 3,
        endPage: 4,
        pages: [
          {
            pageNumber: 3,
            rows: [
              'He who knows other men is discerning; he who knows himself is intelligent.',
              'He who overcomes others is strong; he who overcomes himself is mighty.',
              'He who is satisfied with his lot is rich; he who goes on acting with energy has a firm will.',
              'Be content with what you have; rejoice in the way things are. When you realize there is nothing lacking, the whole world belongs to you.',
            ],
          },
          {
            pageNumber: 4,
            rows: [
              'Care about what other people think and you will always be their prisoner.',
              'A journey of a thousand miles begins beneath one’s feet.',
              'Silence is a source of great strength.',
            ],
          },
        ],
      },
      {
        index: 2,
        title: 'Verse 67: Three Treasures',
        startPage: 5,
        endPage: 6,
        pages: [
          {
            pageNumber: 5,
            rows: [
              'I have three precious things which I prize and hold fast. The first is gentleness; the second is economy; and the third is shrinking from taking precedence of others.',
              'With that gentleness I can be bold; with that economy I can be liberal; shrinking from taking precedence of others, I can become a vessel of the highest honour.',
              'Kindness in words creates confidence. Kindness in thinking creates profoundness. Kindness in giving creates love.',
            ],
          },
          {
            pageNumber: 6,
            rows: [
              'When I let go of what I am, I become what I might be.',
              'To the mind that is still, the whole universe surrenders.',
            ],
          },
        ],
      },
    ],
  },
];

const nowIso = new Date().toISOString();

export const INITIAL_COLLECTIONS: CollectionRecord[] = [
  {
    id: 'col_stoic_mornings',
    name: 'Stoic Mornings',
    description: 'Short passages for calm focus and steady judgment before the day starts.',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'col_philippine_heritage',
    name: 'Philippine Heritage',
    description: 'Passages reflecting history, memory, courage, and love for home.',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'col_craft_of_living',
    name: 'Craft of Living',
    description: 'Reflections on reading, humility, patience, and self-knowledge.',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

export const INITIAL_HIGHLIGHTS: HighlightRecord[] = [
  {
    id: 'hl_seed_noli_1',
    bookId: 'book_noli_me_tangere',
    bookTitle: 'Noli Me Tángere',
    bookAuthor: 'José Rizal',
    publicationYear: '1887',
    chapterTitle: 'Chapter 3: The Schoolhouse Dream',
    pageNumber: 5,
    rowIndex: 2,
    quoteText:
      'I die without seeing the dawn brighten over my native land; you who have it to see, welcome it and forget not those who have fallen during the night.',
    noteText: 'A quiet reminder that every generation builds on the patience and sacrifices of those before it.',
    highlightColor: 'sky',
    isFavorite: true,
    collectionIds: ['col_philippine_heritage'],
    citationStyle: 'editorial',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'hl_seed_meditations_1',
    bookId: 'book_meditations',
    bookTitle: 'Meditations',
    bookAuthor: 'Marcus Aurelius',
    publicationYear: '180 CE',
    chapterTitle: 'Book IV: The Inner Citadel',
    pageNumber: 3,
    rowIndex: 0,
    quoteText:
      'You have power over your mind — not outside events. Realize this, and you will find strength.',
    noteText: 'My anchor whenever work or traffic feels completely outside my control.',
    highlightColor: 'amber',
    isFavorite: true,
    collectionIds: ['col_stoic_mornings', 'col_craft_of_living'],
    citationStyle: 'apa',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'hl_seed_art_1',
    bookId: 'book_art_of_war',
    bookTitle: 'The Art of War',
    bookAuthor: 'Sun Tzu',
    publicationYear: '5th c. BCE',
    chapterTitle: 'Chapter III: Attack by Stratagem',
    pageNumber: 3,
    rowIndex: 0,
    quoteText: 'Supreme excellence consists of breaking the enemy’s resistance without fighting.',
    noteText: 'True leadership resolves friction through preparation and clarity rather than force.',
    highlightColor: 'sage',
    isFavorite: false,
    collectionIds: ['col_craft_of_living'],
    citationStyle: 'chicago',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'hl_seed_pride_1',
    bookId: 'book_pride_prejudice',
    bookTitle: 'Pride and Prejudice',
    bookAuthor: 'Jane Austen',
    publicationYear: '1813',
    chapterTitle: 'Chapter 8: An Accomplished Mind',
    pageNumber: 3,
    rowIndex: 0,
    quoteText:
      'I declare after all there is no enjoyment like reading! How much sooner one tires of any thing than of a book!',
    noteText: 'Always worth sharing with fellow bookworms on slow Sunday afternoons.',
    highlightColor: 'rose',
    isFavorite: true,
    collectionIds: ['col_craft_of_living'],
    citationStyle: 'mla',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];
