import React from 'react';
import { Card, Badge, SectionTitle } from '../components/UI';
import { HOWTO_VIDEO, youtubeEmbed } from '../lib/videoSlots';
import { Play, GraduationCap } from 'lucide-react';
import { tr, uiDir } from '../lib/i18n';
import { OnboardingBanner, OnboardingNext } from '../components/OnboardingStep';

// سكريبت الفيديو مكتوب تحته. كل النصوص هنا بتعدّي على tr().
const BEFORE = 'بص على كلمات الجلسة وانطقها بصوتك. مش لازم تحفظها، بس خلي ودنك تعرفها. وجهّز سؤال واحد تحب تسأله في الحصة.';
const DURING = 'اتكلم أكتر ما تسمع. لو غلطت، عادي، الغلط هو اللي بيعلّمك. وركّز إنك تتكلم وتستفيد بأكبر قدر ممكن.';

const AFTER_STEPS = [
  'راجع الكلمات اللي أخدتها من الموقع: اختار مستواك والليفل وروح لخانة الكلمات، وشوف معناها بالعربي وتعريفها بالإنجليزي واسمع نطقها كويس، وبعدين حل كويز الكلمات.',
  'حط كل كلمة في جملة من عندك عن يومك إنت، وحاول تستخدم معظم الكلمات في الهوم ورك بتاع الدرس اللي المدرب بيديهولكم في آخر السيشن، وهتلاقيه في الـ PDF.',
  'بعد كده ادخل على الجرامر وذاكره كويس، وبعدين حل التمرين اللي عليه. ولو فيه أي مشكلة اسأل الإنستراكتور علشان يعيده ليك السيشن الجاية.',
  'بعد كده تمارين النطق: ذاكرها زي الجرامر، ولو عندك أي سؤال متترددش تسأل فيه.',
  'بعد كده روح على أسئلة السيشن وسجّل لنفسك إجابات على الأسئلة الخاصة بالموضوع. حاول تطبّق الجرامر والكلمات في الكلام.',
];

const TASKS = 'ادخل على التاسكات وخلّص التاسك اليومي، سواء كان إجابة عن سؤال أو قراءة أو استماع وتلخيص. ده مهم، وهتبعته على جروب الواتساب والمدرب بيديك عليه فيدباك.';
const SHADOWING = 'هتلاقي الشادوينج: اختار الليفل بتاعك واعمل شادوينج زي ما هو موضح. بتكرر جملة جملة من الجمل الجاهزة، وبعدين بتكرر ورا المقطع كامل. وتقدر تفتح المقطع كامل وتكرر وراه من غير الجمل اللي تحت.';
const EXTRAS = 'هتلاقي كمان ألعاب ومصادر ويلا نتكلم. دول كلهم تقدر تستخدمهم لو عايز تطوّر من نفسك أكتر وتتكلم إنجليزي أكتر.';
const REMEMBER = [
  'بعد كل سيشن اعمل كويز على اللي خلّصته، وشوف فين نقطة ضعفك، وارجع للكلمات اللي بتنساها.',
  'خليك فاكر: شوية صغيرين كل يوم أحسن بكتير من ساعتين مرة واحدة في الأسبوع.',
  'مش محتاج تذاكر ساعات. محتاج تذاكر بانتظام وتستخدم اللي بتتعلمه. اللغة بتتبني بالكلام، مش بالحفظ.',
];

export default function HowToStudyPage() {
  const dir = uiDir();
  return <div className="stack trial-page">
    <OnboardingBanner step={2} />

    <Card style={{ background: 'linear-gradient(135deg,#0b1220,#16243c)', color: '#fff', border: 0 }}>
      <div className="brief-kicker"><GraduationCap size={14} /> {tr('طريقة المذاكرة')}</div>
      <h1 style={{ margin: '.3rem 0 .6rem' }}>{tr('اذاكر ازاي')}</h1>
      <p style={{ color: '#c6d4e8', lineHeight: 1.9, margin: 0 }}>
        {tr('أهلًا بيك في Speakozy community. اتفرج على الفيديو وبعدها اقرا الخطوات تحته علشان تستفيد بأقصى قدر من السيشنات والموقع.')}
      </p>
    </Card>

    <Card>
      <SectionTitle title={tr('أهلًا بيك في Speakozy community')} action={<Badge tone="green"><Play size={12} /> {tr('فيديو')}</Badge>} />
      <div className="video-frame">
        <iframe referrerPolicy="strict-origin-when-cross-origin" src={youtubeEmbed(HOWTO_VIDEO.youtubeId)} title={tr(HOWTO_VIDEO.title)} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      </div>
    </Card>

    <Card dir={dir}>
      <SectionTitle title={tr('الفيديو بالنص')} />
      <p style={{ lineHeight: 1.9, marginTop: 0 }}>{tr('لو بتحضر السيشن وبتحس إنك مش بتتقدم؟ المشكلة غالبًا مش في السيشن، المشكلة في اللي بيحصل بعدها.')}</p>

      <h3>{tr('قبل الحصة (5 دقايق)')}</h3>
      <p style={{ lineHeight: 1.9 }}>{tr(BEFORE)}</p>

      <h3>{tr('في الحصة')}</h3>
      <p style={{ lineHeight: 1.9 }}>{tr(DURING)}</p>

      <h3>{tr('بعد الحصة')}</h3>
      <ol style={{ lineHeight: 1.9, paddingInlineStart: '1.3rem' }}>
        {AFTER_STEPS.map((s) => <li key={s}>{tr(s)}</li>)}
      </ol>

      <h3>{tr('التاسكات اليومية')}</h3>
      <p style={{ lineHeight: 1.9 }}>{tr(TASKS)}</p>

      <h3>{tr('الشادوينج')}</h3>
      <p style={{ lineHeight: 1.9 }}>{tr(SHADOWING)}</p>

      <h3>{tr('ألعاب ومصادر ويلا نتكلم')}</h3>
      <p style={{ lineHeight: 1.9 }}>{tr(EXTRAS)}</p>

      <h3>{tr('ومتنساش')}</h3>
      <ul style={{ lineHeight: 1.9, paddingInlineStart: '1.3rem' }}>
        {REMEMBER.map((s) => <li key={s}>{tr(s)}</li>)}
      </ul>

      <p style={{ lineHeight: 1.9, marginBottom: 0 }}><strong>{tr('شكرًا ليكم')}</strong><br />Speakozy team<br /><span dir="ltr">anyone can speak English</span></p>
    </Card>

    <OnboardingNext step={2} />
  </div>;
}
