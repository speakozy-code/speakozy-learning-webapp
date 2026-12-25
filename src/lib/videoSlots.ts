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

// فيديو شرح كل سيشن. المفتاح هو id السيشن (مثال: 'l4-s1').
// أي سيشن مش مكتوبة هنا بيظهر مكان الفيديو بتاعها بكلمة «قريبًا».
export const SESSION_VIDEOS: Record<string, LessonVideo> = {
  // E1
  'l1-s1': { youtubeId: 'r_fAb5x9OVY', short: true },
  'l1-s2': { youtubeId: 'BgF7uP__5pg', short: true },
  'l1-s3': { youtubeId: 'Sp8mPW6tv50', short: true },
  'l1-s4': { youtubeId: 'yuPad1vLBuY', short: true },
  'l1-s5': { youtubeId: 'f9sXOGdhcZI', short: true },
  'l1-s6': { youtubeId: 'EvtG9y4gzGg', short: true },
  'l1-s7': { youtubeId: 'UJV7Ztnpdw8', short: true },
  // E2
  'l2-s1': { youtubeId: 'l9atoD6uJtU' },
  'l2-s2': { youtubeId: 'jjBAV4V79Ts' },
  'l2-s3': { youtubeId: 'Qzo8MY7aZYQ' },
  'l2-s4': { youtubeId: 'q4cLV16XnAY' },
  'l2-s5': { youtubeId: 'npnKmUql8GI' },
  'l2-s6': { youtubeId: 'cdbLez6tols' },
  'l2-s7': { youtubeId: 'OZb3Rb8Ym4o' },
  // E3
  'l3-s1': { youtubeId: 'XIXltaFOlQI' },
  'l3-s2': { youtubeId: '1p4w8Mta25w' },
  'l3-s3': { youtubeId: '1DG51M5cGHw' },
  'l3-s4': { youtubeId: 'mhPK5iwG5Zo' },
  'l3-s5': { youtubeId: 'Wt8bLyiDnlk' },
  'l3-s6': { youtubeId: 'GtELsWderYk' },
  'l3-s7': { youtubeId: '05SjrlpHIho' },
  // Pre 1
  'l8-s1': { youtubeId: 'r0mYZGBIyH0' },
  'l8-s2': { youtubeId: 'DOSxXiLn_qg' },
  'l8-s3': { youtubeId: 'zNJPZY2fH5w' },
  'l8-s4': { youtubeId: 'eCJR7lxvc9E' },
  'l8-s5': { youtubeId: 'FtLtdF1BuIQ' },
  'l8-s6': { youtubeId: 'dy-bca9fF8E' },
  'l8-s7': { youtubeId: 'NJdT5Sc4q3M' },
  // Pre 2
  'l9-s1': { youtubeId: 'q1IfFgA9Mkk' },
  'l9-s2': { youtubeId: '5u0Q-n51k8A' },
  'l9-s3': { youtubeId: 'Dhpi6Sym1Vk' },
  'l9-s4': { youtubeId: 'Z4T8wgvsRtk' },
  'l9-s5': { youtubeId: 'ZWu5MW4l5fI' },
  'l9-s6': { youtubeId: 'u74qlyA2fbA' },
  'l9-s7': { youtubeId: 'WFXLBNQ3tkg' },
};

// فيديو شرح كل ليفل (صفحة «شرح الليفل»). المفتاح هو id الليفل (مثال: 'l4').
export const LEVEL_VIDEOS: Record<string, LessonVideo> = {
  l1: { youtubeId: 'JLY_E98CQ2U', short: true }, // E1
  l2: { youtubeId: 'R01Gu0dfblE' }, // E2
  l3: { youtubeId: 'ktp55x2h3qs' }, // E3
  l8: { youtubeId: 'nGQaEanDiRw' }, // Pre 1
};

export type ShadowVideo = { title: string; youtubeId: string };

export const SHADOWING_VIDEOS: Record<string, ShadowVideo[]> = {
  l1: [], l2: [], l3: [], l8: [], l9: [], l10: [],
  l4: [
    { title: 'Shadowing 1 — Inter 1', youtubeId: 'GFT1-b9vN-E' },
    { title: 'Shadowing 2 — Inter 1', youtubeId: 'UuL_wHXFxkM' },
    { title: 'Shadowing 3 — Inter 1', youtubeId: 'TZKNdUd4Rcg' },
    { title: 'Shadowing 4 — Inter 1', youtubeId: '-9bEBGalrKQ' },
    { title: 'Shadowing 5 — Inter 1', youtubeId: 'eFLAjD2Jt_w' },
    { title: 'Shadowing 6 — Inter 1', youtubeId: '_hahvDy_eC4' },
  ], l5: [
    { title: 'Shadowing 1 — Inter 2', youtubeId: 'FnoH3QPNS7Q' },
    { title: 'Shadowing 2 — Inter 2', youtubeId: 'WGAX2eStbwc' },
    { title: 'Shadowing 3 — Inter 2', youtubeId: 'h4rJhUPcOH8' },
    { title: 'Shadowing 4 — Inter 2', youtubeId: 'b2ITUZNOGH8' },
    { title: 'Shadowing 5 — Inter 2', youtubeId: 'NSQHvoCnxXM' },
    { title: 'Shadowing 6 — Inter 2', youtubeId: 'JjTLTwtRpos' },
  ],
  l6: [
    { title: 'Shadowing 1 — Inter 3', youtubeId: 'Jd2KKh-_O2A' },
    { title: 'Shadowing 2 — Inter 3', youtubeId: 'OcY-jZojr3M' },
    { title: 'Shadowing 3 — Inter 3', youtubeId: 'y4s4_AKwGGk' },
    { title: 'Shadowing 4 — Inter 3', youtubeId: 'AchjadlAglQ' },
    { title: 'Shadowing 5 — Inter 3', youtubeId: '2SN5Zgy4Oec' },
    { title: 'Shadowing 6 — Inter 3', youtubeId: 'tiHn9qAy-3U' },
  ],
  l7: [
    { title: 'Shadowing 1 — Upper 1', youtubeId: '_HjkIulvjvg' },
    { title: 'Shadowing 2 — Upper 1', youtubeId: 'xyY3EPGhF0s' },
    { title: 'Shadowing 3 — Upper 1', youtubeId: 'TlsOHzeV5zQ' },
    { title: 'Shadowing 4 — Upper 1', youtubeId: 'FwIeucSxtO4' },
    { title: 'Shadowing 5 — Upper 1', youtubeId: 'rz-wyzKfoZE' },
    { title: 'Shadowing 6 — Upper 1', youtubeId: 'SSXoUrZ1K_A' },
  ],
  l11: [
    { title: 'Shadowing 1 — Upper 2', youtubeId: 'FACOM4icmKk' },
    { title: 'Shadowing 2 — Upper 2', youtubeId: 'JSEQ6zPTDKQ' },
    { title: 'Shadowing 3 — Upper 2', youtubeId: '6rV6lEdiNcM' },
    { title: 'Shadowing 4 — Upper 2', youtubeId: 'JIiL4J4VS1k' },
    { title: 'Shadowing 5 — Upper 2', youtubeId: 'frvOfY5ufyA' },
    { title: 'Shadowing 6 — Upper 2', youtubeId: 'ly13pYgL3jc' },
  ],
  l12: [
    { title: 'Shadowing 1 — Upper 3', youtubeId: 'wA-FgZxIQ2E' },
    { title: 'Shadowing 2 — Upper 3', youtubeId: '9RmzhX5CKTM' },
    { title: 'Shadowing 3 — Upper 3', youtubeId: 'ZifQNqH4BJ4' },
    { title: 'Shadowing 4 — Upper 3', youtubeId: '46b8DlXtLPM' },
    { title: 'Shadowing 5 — Upper 3', youtubeId: 'iJpojFbxHqY' },
  ],
};

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;
