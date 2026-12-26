// أماكن فيديوهات اليوتيوب: السيشن التجريبية وفيديوهات الشادوينج لكل مستوى.
// لما اللينكات توصل، حط معرف الفيديو (youtubeId) هنا.
export const TRIAL_VIDEO: { youtubeId: string; title: string } = {
  youtubeId: 'xfJvpEpxRtg',
  title: 'من نحن — شرح الموقع',
};

// فيديو «اذاكر ازاي» — تبويب لوحده، والسكريبت مكتوب تحته.
export const HOWTO_VIDEO: { youtubeId: string; title: string } = {
  youtubeId: 'VNvUhZ-NFKc',
  title: 'اذاكر ازاي',
};

/** short: true للفيديو الطولي (YouTube Shorts)، ومن غيرها يبقى فيديو عرضي عادي. */
export type LessonVideo = { youtubeId: string; short?: boolean };

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
