/**
 * Daily-task LISTENING tasks, from Pre 3 upwards (they replace the reading tasks). One video per lesson, two for the last
 * lesson of a level (a week of its own). Every video is a public YouTube link on the topic of that lesson, mostly BBC Learning
 * English "6 Minute English" (about 6 minutes). The student opens it, listens (as many times as needed) and summarizes what
 * they heard. If a link ever stops working, replace its url here — nothing else depends on it.
 */
export interface TaskListening { url: string; title: string }

const yt = (id: string, title: string): TaskListening => ({ url: `https://www.youtube.com/watch?v=${id}`, title });

export const TASK_LISTENING: Record<string, TaskListening[]> = {
  // ───────── Pre 3 · A2++ ─────────
  'l10-s1': [yt('RS4MrptnnP8', 'Tech that refuses to die — 6 Minute English')],
  'l10-s2': [yt('26PrgjTboVQ', 'Are you following your dreams? — 6 Minute English')],
  'l10-s3': [yt('VZcW--Wi7mY', 'Divorce: Why does it happen? — 6 Minute English')],
  'l10-s4': [yt('af7VzZTzmlg', 'Keeping kids off smartphones — 6 Minute English')],
  'l10-s5': [yt('5wynL5ttotw', 'How important is politeness? — 6 Minute English')],
  'l10-s6': [yt('0VPwGqiWT04', 'Are you good at complaining? — 6 Minute English')],
  'l10-s7': [yt('zsOnAHAY6to', 'Money and lifestyle — 6 Minute English'), yt('GdGcE_-_T8Y', 'Is being thrifty a virtue? — 6 Minute English')],
  // ───────── Inter 1 · B1 ─────────
  'l4-s1': [yt('oAH2gBI7fcc', 'Is social media a distraction? — 6 Minute English')],
  'l4-s2': [yt('UhR-Bn4UII0', 'Is tourism harmful? — 6 Minute English')],
  'l4-s3': [yt('8yzy7ucYcII', 'Do you lead a sedentary lifestyle? — 6 Minute English')],
  'l4-s4': [yt('KAYMQPbVpjs', 'How movies are made: from idea to big screen')],
  'l4-s5': [yt('2zFyz6uO9-0', 'Being a beauty influencer — 6 Minute English')],
  'l4-s6': [yt('WAaAoXsIHvI', 'How much risk are you prepared to take? — 6 Minute English')],
  'l4-s7': [yt('KkrhHUeMjIU', 'Are you addicted to your smartphone? — 6 Minute English'), yt('FjU9qyTZ_OU', 'Addicted to sugar — 6 Minute English')],
  // ───────── Inter 2 · B1+ ─────────
  'l5-s1': [yt('tyvMjvvrq74', "Artificial Intelligence - what can and can't it do? — 6 Minute English")],
  'l5-s2': [yt('lvbKQeRfpeo', 'How to build good habits — 6-Minute English Podcast')],
  'l5-s3': [yt('1jgT2Wgsox8', 'The decluttering trend: how do I declutter? — 6 Minute English')],
  'l5-s4': [yt('cTsfzLTBuo0', 'Morality of charity')],
  'l5-s5': [yt('1iHeeMlOsyc', 'Why we forget the things we learn — 6 Minute English')],
  'l5-s6': [yt('UEH3oRSgVXQ', 'Can you stop a disaster? — 6 Minute English')],
  'l5-s7': [yt('mEoSi6l99OE', 'Mystery flying objects — 6 Minute English'), yt('oEYdFShk3Bw', 'Conspiracy theories — 6 Minute English')],
  // ───────── Inter 3 · B2 ─────────
  'l6-s1': [yt('V2eW5jGQe8I', 'Are you unhappy at work? — 6 Minute English')],
  'l6-s2': [yt('sv9DItmJvlI', 'How do climate scientists make predictions? — 6 Minute English')],
  'l6-s3': [yt('COB_5wL_xv4', 'Is happiness the key to success? — 6 Minute English')],
  'l6-s4': [yt('wAV-vbHLn3Q', 'Making male friends — 6 Minute English')],
  'l6-s5': [yt('pEO9-iPZQWA', 'Climate and extreme weather — 6 Minute English')],
  'l6-s6': [yt('M4CIveEDtmk', 'How offenders are sentenced in England and Wales')],
  'l6-s7': [yt('4KcXgXgSxDI', 'Becoming a musician — 6 Minute English'), yt('bizx7atWYkQ', 'How creative should we be? — 6 Minute English')],
  // ───────── Upper 1 · B2+ ─────────
  'l7-s1': [yt('16hzMhzgaM0', 'Life in the modern office — 6 Minute English')],
  'l7-s2': [yt('qi0EVKFugGI', 'Unlocking the secrets of the subconscious mind')],
  'l7-s3': [yt('Dk8AAU_UdVk', 'Nudges: the secrets of persuasion — 6 Minute English')],
  'l7-s4': [yt('xF-5ZD5e27A', "Gen Z feels left behind as debt, low wages and housing costs crush the 'American dream'")],
  'l7-s5': [yt('n56Qi2iXjz0', 'Learn history in 6 minutes')],
  'l7-s6': [yt('QdE63sYqwd8', 'Why are we all so stressed? — 6 Minute English')],
  'l7-s7': [yt('eN5lFu8Sdts', 'English speaking practice: the topic of habits'), yt('vq2x7k_nofw', 'Exercise for the lazy — 6 Minute English')],
  // ───────── Upper 2 · B2+ ─────────
  'l11-s1': [yt('uxtXEuK05-w', 'What is the key to happiness? — 6 Minute English')],
  'l11-s2': [yt('9xbXP5LMmUs', 'How to stay motivated — 6-Minute English Podcast')],
  'l11-s3': [yt('oTPZWpQ9pbA', 'Cultural differences and body language — 6 Minute English')],
  'l11-s4': [yt('Fez57g8jMNM', 'Why laughter is the best medicine — 6 Minute English')],
  'l11-s5': [yt('iWNrrXmzXsQ', 'What makes a superhero? — 6 Minute English')],
  'l11-s6': [yt('N3SgpY3nyO8', 'Relaxing drug laws: a good idea? — 6 Minute English')],
  'l11-s7': [yt('3-icphihD6Y', 'Could you give up fast fashion? — 6 Minute English'), yt('xZxmMQCZsu4', 'High heels: fashion or oppression? — 6 Minute English')],
};
