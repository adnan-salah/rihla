// The hand-written part of Section 7 (Units 201 to 205): five extra grammar units, added after the course was finished.
// They teach points that earlier units worked around: "these two" and "those people", doing words for two people,
// the she-forms of 11 to 19, "you did" to a group, and words that end like غَالٍ.
// tools/seed-units.js turns this into unit files. Everything here is unreviewed until a fluent reader approves it.
//
// The shape of a unit is described at the top of course-61-100.js.

/** Extra forms of words, so sentences can use them. Keyed by the stopping form. Forms given in the earlier
 *  course files are kept: a list here only adds to them. Give each word one entry in this file. */
export const FORMS = {
  // Unit 201: "two" forms of describing words and she-words.
  'جَدِيد': ['جَدِيدَانِ'], 'سَيَّارَة': ['سَيَّارَتَانِ'], 'سَرِيع': ['سَرِيعَتَانِ'], 'صَدِيق': ['صَدِيقَات'], 'بَعِيد': ['بَعِيدَة'], 'عَمِلَ': ['يَعْمَلُونَ'],
  // Unit 202: doing words for two people.
  'يَلْعَبُ': ['يَلْعَبَانِ', 'لَعِبْتُمْ'], 'كَتَبَ': ['تَكْتُبَانِ'], 'دَرَسَ': ['تَدْرُسَانِ'], 'أُخْت': ['أُخْتَانِ'], 'مَشَى': ['مَشَيَا'],
  'تَأَخَّرَ': ['تَأَخَّرْتُمَا', 'تَأَخَّرْتُمْ'], 'جَلَسَ': ['اجْلِسَا'], 'تَوْأَم': ['تَوْأَمَانِ'], 'سَاعَدَ': ['نُسَاعِدُ'],
  // Unit 203: the she-form of "two" inside "twelve".
  'اثْنَانِ': ['اثْنَتَا'], 'رَأَى': ['رَأَوْا'], 'قِرْد': ['قُرُود'],
  // Unit 204: "you did", said to a group.
  'ذَهَبَ': ['ذَهَبْتُمْ'], 'أَكَلَ': ['أَكَلْتُمْ'], 'كَانَ': ['كُنْتُمْ'], 'فَهِمَ': ['فَهِمْتُمْ'], 'فَعَلَ': ['فَعَلْتُمْ'], 'طَبَخَ': ['طَبَخْتُمْ'],
  'نَظَّفَ': ['نَظَّفْنَا'], 'غَسَلَ': ['غَسَلْنَا'], 'رَتَّبَ': ['رَتَّبْنَا'], 'تَعِبَ': ['تَتْعَبِينَ'],
  // Unit 205: words that end like غَالٍ get their ي back after ال and before ـًا.
  'وَادٍ': ['وَادِي'], 'رَاعٍ': ['رَاعِي', 'رَاعِيًا'], 'نَادٍ': ['نَادِي'], 'عَالٍ': ['عَالِي', 'عَالِيَة', 'عَالِيًا'], 'كَافٍ': ['كَافِي', 'كَافِيًا'], 'أَعْطَى': ['أَعْطَاهُ'], 'حَبْل': ['حَبْلَيْنِ'],
};

export const UNITS = [
  { n: 201, title: 'These two, and those people', goal: 'Read the pointing words for two things and for groups of people.', lamp: 'هٰؤ', story: ['صُوَرُ الْأُسْرَةِ', 'The family photos'],
    guide: 'This is the first of five extra units. Each one teaches a point of grammar that the main course stepped around.\n\nYou know هذا and هذه for "this", and ذلك and تلك for "that". Each points at one thing.\n\nArabic has a separate word for pointing at two things.\n\nهذان is "these two" for he-words: هذان ولدان, "these are two boys".\n\nهاتان is "these two" for she-words: هاتان بنتان, "these are two girls".\n\nFor a group of three or more people there is one word, whether they are men or women: هؤلاء, "these".\n\nFor a group of people further away: أولئك, "those".\n\nA spelling surprise: هذان and هؤلاء are written without the long alif you hear after the ه, just like هذا. And أولئك has a و that is written but not said. The marks show you: هٰذَانِ، هٰؤُلَاءِ، أُولٰئِكَ.\n\nOne more thing: هؤلاء and أولئك are only for people. For a group of things, Arabic uses هذه and تلك.',
    words: [['هٰذَانِ', 'these two (for he-words)', 'p'], ['هَاتَانِ', 'these two (for she-words)', 'p'], ['هٰؤُلَاءِ', 'these (people)', 'p'], ['أُولٰئِكَ', 'those (people)', 'p']],
    s: [['هٰذَانِ وَلَدَانِ.', 'These are two boys.'], ['هَاتَانِ بِنْتَانِ.', 'These are two girls.'], ['هٰذَانِ الْكِتَابَانِ جَدِيدَانِ.', 'These two books are new.'], ['هَاتَانِ السَّيَّارَتَانِ سَرِيعَتَانِ.', 'These two cars are fast.'],
      ['هٰؤُلَاءِ طُلَّابٌ.', 'These are students.'], ['هٰؤُلَاءِ الْأَوْلَادُ يَلْعَبُونَ فِي الْحَدِيقَةِ.', 'These boys are playing in the garden.'], ['أُولٰئِكَ مُعَلِّمُونَ.', 'Those are teachers.'], ['أُولٰئِكَ الرِّجَالُ يَعْمَلُونَ فِي السُّوقِ.', 'Those men work in the market.'], ['هٰؤُلَاءِ الْبَنَاتُ صَدِيقَاتِي.', 'These girls are my friends.']],
    p: [['فَتَحَتْ لَيْلَى كِتَابَ الصُّوَرِ وَقَالَتْ لِصَدِيقَتِهَا هُدَى: هٰذِهِ صُوَرُ أُسْرَتِي.', 'Layla opened the photo book and said to her friend Huda: these are my family\'s photos.'],
      ['هٰذَانِ جَدِّي وَجَدَّتِي أَمَامَ الْبَيْتِ الْقَدِيمِ.', 'These two are my grandfather and my grandmother in front of the old house.'],
      ['وَهَاتَانِ الْبِنْتَانِ أُخْتِي وَبِنْتُ عَمِّي.', 'And these two girls are my sister and my uncle\'s daughter.'],
      ['سَأَلَتْ هُدَى: وَمَنْ هٰؤُلَاءِ الْأَوْلَادُ؟', 'Huda asked: and who are these boys?'],
      ['قَالَتْ لَيْلَى: هٰؤُلَاءِ أَوْلَادُ عَمِّي. يَسْكُنُونَ فِي مَدِينَةٍ بَعِيدَةٍ.', 'Layla said: these are my uncle\'s children. They live in a faraway city.'],
      ['وَمَنْ أُولٰئِكَ الرِّجَالُ خَلْفَ الشَّجَرَةِ؟', 'And who are those men behind the tree?'],
      ['ضَحِكَتْ لَيْلَى وَقَالَتْ: أُولٰئِكَ جِيرَانُنَا. كَانُوا مَعَنَا فِي ذٰلِكَ الْيَوْمِ.', 'Layla laughed and said: those are our neighbours. They were with us on that day.'],
      ['قَالَتْ هُدَى: أُسْرَتُكِ كَبِيرَةٌ!', 'Huda said: your family is big!']],
    q: [['Who are the two people in front of the old house?', 'Layla\'s grandfather and grandmother', 'Layla\'s neighbours', 'Layla\'s uncle and his sons'], ['Where do the boys in the photo live?', 'In a faraway city', 'Behind the tree', 'In the old house'], ['Who are the men behind the tree?', 'The neighbours', 'Layla\'s uncles', 'Teachers'], ['Which word does Layla use for the two girls?', 'هَاتَانِ', 'هٰذَانِ', 'هٰؤُلَاءِ']] },

  { n: 202, title: 'Doing words for two people', goal: 'Read doing words when exactly two people do something.', lamp: 'ـَا', story: ['التَّوْأَمَانِ وَالْقِطَّةُ', 'The twins and the cat'],
    guide: 'You have read naming words for two: ولدان, "two boys". Doing words have a form for two as well.\n\nIn the past, add ا to the "he" form: ذهب, "he went", becomes ذهبا, "they two went". For two women or girls, add تا: ذهبتا.\n\nIn the present, the ending is ان: يلعب, "he plays", becomes يلعبان, "they two play". For two women or girls it starts with ت: تلعبان.\n\nThe word for "they two" is هما, which you know. The word for "you two" is new: أنتما.\n\n"You two did" ends in تما: تأخرتما, "you two were late".\n\nTelling two people to do something ends in ا: اجلسا, "sit down, you two".\n\nOne rule saves a lot of work. When the doing word comes before the people, it stays in the form for one: ذهب الولدان, "the two boys went". It only takes its "two" form when it comes after them, or when they are not named: الولدان ذهبا.\n\nBe careful with ا at the end of a doing word. In ذهبا it means two people. In ذهبوا, which you know, the ا is silent and the و means many.\n\nIn everyday speech most people use the "many" forms for two. You will meet the "two" forms in books, in the news and in careful writing.',
    words: [['أَنْتُمَا', 'you (two)', 'p']],
    s: [['الْوَلَدَانِ ذَهَبَا إِلَى الْمَدْرَسَةِ.', 'The two boys went to school.'], ['الْبِنْتَانِ ذَهَبَتَا إِلَى السُّوقِ.', 'The two girls went to the market.'], ['هُمَا يَلْعَبَانِ فِي الْحَدِيقَةِ.', 'They (two) are playing in the garden.'], ['الْأُخْتَانِ تَكْتُبَانِ رِسَالَةً.', 'The two sisters are writing a letter.'],
      ['أَنْتُمَا تَدْرُسَانِ كَثِيرًا.', 'You two study a lot.'], ['ذَهَبَ الْوَلَدَانِ إِلَى الْبَحْرِ.', 'The two boys went to the sea.'], ['جَلَسَتِ الْبِنْتَانِ تَحْتَ الشَّجَرَةِ.', 'The two girls sat under the tree.'], ['أَكَلَا التُّفَّاحَ ثُمَّ شَرِبَا الْمَاءَ.', 'They (two) ate the apples, then drank the water.']],
    p: [['سَامِي وَآدَمُ أَخَوَانِ. هُمَا تَوْأَمَانِ.', 'Sami and Adam are two brothers. They are twins.'],
      ['فِي الصَّبَاحِ خَرَجَا مِنَ الْبَيْتِ وَمَشَيَا إِلَى الْمَدْرَسَةِ.', 'In the morning they went out of the house and walked to school.'],
      ['فِي الطَّرِيقِ وَجَدَا قِطَّةً صَغِيرَةً تَحْتَ سَيَّارَةٍ.', 'On the way they found a small cat under a car.'],
      ['قَالَ سَامِي: هِيَ جَائِعَةٌ. وَقَالَ آدَمُ: وَخَائِفَةٌ.', 'Sami said: she is hungry. And Adam said: and afraid.'],
      ['وَضَعَا أَمَامَهَا خُبْزًا وَمَاءً.', 'They put bread and water in front of her.'],
      ['ثُمَّ نَظَرَا إِلَى السَّاعَةِ وَرَكَضَا إِلَى الْمَدْرَسَةِ.', 'Then they looked at the clock and ran to school.'],
      ['سَأَلَتِ الْمُعَلِّمَةُ: لِمَاذَا تَأَخَّرْتُمَا؟', 'The teacher asked: why were you two late?'],
      ['قَالَا مَعًا: كُنَّا نُسَاعِدُ قِطَّةً! ضَحِكَتِ الْمُعَلِّمَةُ وَقَالَتْ: اجْلِسَا.', 'They said together: we were helping a cat! The teacher laughed and said: sit down, you two.']],
    q: [['What did the twins find on the way?', 'A small cat under a car', 'A lost bag', 'Their teacher'], ['What did they put in front of the cat?', 'Bread and water', 'Milk and fish', 'An apple'], ['Why were they late for school?', 'They were helping the cat', 'They walked slowly', 'They went back home'], ['What does اجْلِسَا tell you about how many people the teacher is talking to?', 'Two', 'One', 'A whole class']] },

  { n: 203, title: 'Eleven to nineteen with she-words', goal: 'Read the numbers 11 to 19 when they count she-words.', lamp: '١٣', story: ['رِحْلَةُ الصَّفِّ', 'The class trip'],
    guide: 'In Unit 74 you learnt the numbers 11 to 19 as they are used with he-words: ثلاثة عشر ولدا, "thirteen boys".\n\nWith she-words both halves of the number change.\n\nFrom 13 to 19, the first half loses its ة and the second half gains one: ثلاث عشرة بنتا, "thirteen girls". Compare the two side by side:\n\nثلاثة عشر ولدا\n\nثلاث عشرة بنتا\n\nEleven and twelve have their own she-forms.\n\nEleven is أحد عشر with he-words and إحدى عشرة with she-words. إحدى is a new word.\n\nTwelve is اثنا عشر with he-words and اثنتا عشرة with she-words.\n\nTwo things stay the same as before. The thing counted is one, not many, and it ends in two fathas: بنتا. And both halves of the number end in a fatha whatever their place in the sentence.\n\nTwelve is the one exception: when it is the thing acted on, or follows a word like في or من, its first half changes its ending. This unit only uses twelve where it keeps its ا, so you do not need that yet.\n\nIt looks back to front, and it is. Arabic speakers learn this rule at school too.',
    words: [['إِحْدَى', 'one (for a she-word, in "eleven")', 'i']],
    s: [['فِي الصَّفِّ إِحْدَى عَشْرَةَ بِنْتًا.', 'In the class there are eleven girls.'], ['فِي الصَّفِّ أَحَدَ عَشَرَ وَلَدًا.', 'In the class there are eleven boys.'], ['عَلَى الْجِدَارِ اثْنَتَا عَشْرَةَ صُورَةً.', 'On the wall there are twelve pictures.'], ['عَلَى الطَّاوِلَةِ اثْنَا عَشَرَ كِتَابًا.', 'On the table there are twelve books.'],
      ['فِي الشَّارِعِ ثَلَاثَ عَشْرَةَ سَيَّارَةً.', 'In the street there are thirteen cars.'], ['عُمْرُ أُخْتِي خَمْسَ عَشْرَةَ سَنَةً.', 'My sister is fifteen years old.'], ['قَرَأْتُ سِتَّ عَشْرَةَ صَفْحَةً.', 'I read sixteen pages.'], ['فِي الْحَدِيقَةِ ثَمَانِيَ عَشْرَةَ شَجَرَةً.', 'In the garden there are eighteen trees.'], ['فِي الْحَقِيبَةِ تِسْعَةَ عَشَرَ قَلَمًا.', 'In the bag there are nineteen pens.']],
    p: [['ذَهَبَ الصَّفُّ فِي رِحْلَةٍ إِلَى حَدِيقَةِ الْحَيَوَانِ.', 'The class went on a trip to the zoo.'],
      ['فِي الْحَافِلَةِ ثَلَاثَةَ عَشَرَ وَلَدًا وَأَرْبَعَ عَشْرَةَ بِنْتًا.', 'In the bus there were thirteen boys and fourteen girls.'],
      ['عَدَّتِ الْمُعَلِّمَةُ الْأَوْلَادَ ثُمَّ الْبَنَاتِ.', 'The teacher counted the boys, then the girls.'],
      ['فِي الْحَدِيقَةِ رَأَوْا سِتَّ عَشْرَةَ سَمَكَةً فِي الْمَاءِ.', 'In the zoo they saw sixteen fish in the water.'],
      ['وَعَدَّ سَامِي سَبْعَ عَشْرَةَ شَجَرَةً فِي الطَّرِيقِ.', 'And Sami counted seventeen trees on the way.'],
      ['بَعْدَ الظُّهْرِ عَدَّتِ الْمُعَلِّمَةُ مَرَّةً أُخْرَى: ثَلَاثَةَ عَشَرَ وَلَدًا، وَثَلَاثَ عَشْرَةَ بِنْتًا فَقَطْ!', 'In the afternoon the teacher counted one more time: thirteen boys, and only thirteen girls!'],
      ['سَأَلَتْ: أَيْنَ لَيْلَى؟', 'She asked: where is Layla?'],
      ['كَانَتْ لَيْلَى أَمَامَ الْقُرُودِ تَضْحَكُ.', 'Layla was in front of the monkeys, laughing.']],
    q: [['How many girls were in the bus at the start?', 'Fourteen', 'Thirteen', 'Sixteen'], ['What did Sami count on the way?', 'Seventeen trees', 'Sixteen fish', 'Thirteen boys'], ['How many girls did the teacher count in the afternoon?', 'Thirteen', 'Fourteen', 'Eleven'], ['Where was Layla?', 'In front of the monkeys', 'In the bus', 'By the water']] },

  { n: 204, title: '"You did", to a group', goal: 'Read doing words in the past when they speak to several people.', lamp: 'تُمْ', story: ['مُفَاجَأَةٌ لِلْأُمِّ', 'A surprise for Mother'],
    guide: 'You know how to say "you did" to one person: ذهبت. With a fatha on the ت it speaks to a man or boy, with a kasra to a woman or girl.\n\nTo speak to a group, the ending is تم: ذهبتم, "you all went".\n\nIt matches the word أنتم, "you" to a group, which you know, and the ending كم, "your": بيتكم, "your house".\n\nThe same ending goes on every doing word in the past:\n\nأكلتم, "you all ate".\n\nكتبتم, "you all wrote".\n\nكنتم, "you all were".\n\nBefore a word that starts with ال, the م takes a small damma so the two words join smoothly: هل فهمتم السؤال؟\n\nDo not mix it up with تما, which you met in Unit 202 and which speaks to exactly two people.\n\nThere is also a form for a group of women only, ending in تن. It is rare, and this course leaves it out.',
    words: [],
    s: [['هَلْ ذَهَبْتُمْ إِلَى الْمَدْرَسَةِ الْيَوْمَ؟', 'Did you all go to school today?'], ['مَاذَا أَكَلْتُمْ فِي الْفُطُورِ؟', 'What did you all eat at breakfast?'], ['أَيْنَ كُنْتُمْ أَمْسِ؟', 'Where were you all yesterday?'], ['لِمَاذَا تَأَخَّرْتُمْ؟', 'Why were you all late?'],
      ['أَنْتُمْ لَعِبْتُمْ جَيِّدًا.', 'You all played well.'], ['هَلْ فَهِمْتُمُ السُّؤَالَ؟', 'Did you all understand the question?'], ['مَاذَا فَعَلْتُمْ فِي الْعُطْلَةِ؟', 'What did you all do in the holidays?']],
    p: [['رَجَعَتِ الْأُمُّ مِنَ الْعَمَلِ وَوَجَدَتِ الْبَيْتَ نَظِيفًا.', 'Mother came back from work and found the house clean.'],
      ['سَأَلَتْ أَوْلَادَهَا: مَاذَا فَعَلْتُمْ؟', 'She asked her children: what did you all do?'],
      ['قَالَ سَامِي: نَظَّفْنَا الْغُرَفَ كُلَّهَا.', 'Sami said: we cleaned all the rooms.'],
      ['وَقَالَتْ لَيْلَى: وَغَسَلْنَا الصُّحُونَ وَرَتَّبْنَا الْمَطْبَخَ.', 'And Layla said: and we washed the plates and tidied the kitchen.'],
      ['قَالَتِ الْأُمُّ: وَهَلْ طَبَخْتُمْ أَيْضًا؟', 'Mother said: and did you all cook too?'],
      ['ضَحِكُوا وَقَالُوا: نَعَمْ، طَبَخْنَا الْعَشَاءَ مَعَ أَبِي.', 'They laughed and said: yes, we cooked dinner with Dad.'],
      ['قَالَتِ الْأُمُّ: لِمَاذَا فَعَلْتُمْ كُلَّ هٰذَا؟', 'Mother said: why did you all do all this?'],
      ['قَالُوا: لِأَنَّكِ تَتْعَبِينَ كُلَّ يَوْمٍ، وَالْيَوْمُ يَوْمُ رَاحَتِكِ.', 'They said: because you get tired every day, and today is your day of rest.']],
    q: [['What did Mother find when she came home?', 'A clean house', 'A party', 'Nobody at home'], ['Who washed the plates?', 'The children', 'Mother', 'The neighbours'], ['Who helped the children cook dinner?', 'Their father', 'Their grandmother', 'Nobody'], ['Why did the children do all this?', 'Because their mother gets tired every day', 'Because the teacher asked them to', 'Because guests were coming']] },

  { n: 205, title: 'Words that end like غَالٍ', goal: 'Read words whose last letter ي hides and comes back.', lamp: 'ـٍ', story: ['الرَّاعِي وَالْحُفْرَةُ', 'The shepherd and the hole'],
    guide: 'You know غال, "expensive", and قاض, "judge". Both end in two kasras, ـٍ, and both hide a letter.\n\nThese words really end in ي. When the word has no ال and no ending, the ي drops out and two kasras stand in its place: واد, "a valley".\n\nPut ال in front and the ي comes back: الوادي, "the valley".\n\nIt also comes back before the ending ـًا: رأيت راعيا, "I saw a shepherd".\n\nAnd it comes back in the she-form: عال, "high", becomes عالية.\n\nSo one word can look three ways:\n\nواد، الوادي، واديا\n\nThis unit has five new words of this kind. Each has the same shape as كاتب, "writer", made from a root whose last letter is a weak one.\n\nA tip for reading text without marks: a short word that seems to stop one letter early, like واد or عال or كاف, is very often one of these. Try adding the ي and see whether you know the word.',
    words: [['وَادٍ', 'valley', 'i'], ['رَاعٍ', 'shepherd', 'i'], ['نَادٍ', 'club', 'i'], ['عَالٍ', 'high;loud', 'i'], ['كَافٍ', 'enough', 'i']],
    s: [['هٰذَا وَادٍ عَمِيقٌ.', 'This is a deep valley.'], ['نَزَلْنَا إِلَى الْوَادِي.', 'We went down to the valley.'], ['الرَّاعِي مَعَ الْغَنَمِ.', 'The shepherd is with the sheep.'], ['رَأَيْتُ رَاعِيًا عَلَى الْجَبَلِ.', 'I saw a shepherd on the mountain.'],
      ['أَلْعَبُ فِي نَادٍ قَرِيبٍ مِنَ الْبَيْتِ.', 'I play in a club near the house.'], ['النَّادِي مَفْتُوحٌ كُلَّ يَوْمٍ.', 'The club is open every day.'], ['هٰذَا الْجَبَلُ عَالٍ.', 'This mountain is high.'], ['هٰذِهِ الشَّجَرَةُ عَالِيَةٌ.', 'This tree is high.'], ['هٰذَا الطَّعَامُ كَافٍ لَنَا.', 'This food is enough for us.']],
    p: [['فِي وَادٍ بَعِيدٍ بَيْنَ جِبَالٍ عَالِيَةٍ يَعِيشُ رَاعٍ مَعَ غَنَمِهِ.', 'In a faraway valley between high mountains lives a shepherd with his sheep.'],
      ['كُلَّ صَبَاحٍ يَصْعَدُ الرَّاعِي إِلَى مَكَانٍ عَالٍ وَيَنْظُرُ إِلَى الْوَادِي.', 'Every morning the shepherd goes up to a high place and looks at the valley.'],
      ['فِي يَوْمٍ مِنَ الْأَيَّامِ سَمِعَ صَوْتًا عَالِيًا: خَرُوفٌ صَغِيرٌ سَقَطَ فِي حُفْرَةٍ.', 'One day he heard a loud sound: a small sheep had fallen into a hole.'],
      ['نَزَلَ الرَّاعِي بِسُرْعَةٍ، لٰكِنَّ الْحَبْلَ الَّذِي مَعَهُ لَمْ يَكُنْ كَافِيًا.', 'The shepherd went down quickly, but the rope he had with him was not enough.'],
      ['رَآهُ مُسَافِرٌ فِي الطَّرِيقِ وَأَعْطَاهُ حَبْلَهُ.', 'A traveller on the road saw him and gave him his own rope.'],
      ['رَبَطَ الرَّاعِي الْحَبْلَيْنِ مَعًا وَأَخْرَجَ الْخَرُوفَ مِنَ الْحُفْرَةِ.', 'The shepherd tied the two ropes together and took the sheep out of the hole.'],
      ['قَالَ الرَّاعِي لِلْمُسَافِرِ: شُكْرًا لَكَ. حَبْلٌ وَاحِدٌ لَمْ يَكُنْ كَافِيًا.', 'The shepherd said to the traveller: thank you. One rope was not enough.']],
    q: [['Where does the shepherd live?', 'In a faraway valley between high mountains', 'In a club near the house', 'In a big city'], ['What fell into the hole?', 'A small sheep', 'The traveller', 'The rope'], ['Why could the shepherd not reach it at first?', 'His rope was not long enough', 'The hole was full of water', 'He was afraid'], ['Who helped him?', 'A traveller on the road', 'Another shepherd', 'His son']] },
];
