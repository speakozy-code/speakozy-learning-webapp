import React from 'react';
import { Card, Badge, SectionTitle } from '../components/UI';
import { HOWTO_VIDEO, youtubeEmbed } from '../lib/videoSlots';
import { Play, GraduationCap, Clock, Mic, CheckCircle2, ListChecks, Headphones, Gamepad2, MessageCircle, Sparkles, Repeat, Target, Flame } from 'lucide-react';
import { go } from '../App';
import { FAQ } from '../lib/help';
import { tr, uiDir } from '../lib/i18n';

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

    <Card dir={dir} className="howto-guide">
      <SectionTitle title={tr('خطتك مع كل سيشن')} action={<Badge tone="green"><ListChecks size={12} /> {tr('خطوات')}</Badge>} />
      <blockquote className="howto-hook">{tr('لو بتحضر السيشن وبتحس إنك مش بتتقدم؟ المشكلة غالبًا مش في السيشن، المشكلة في اللي بيحصل بعدها.')}</blockquote>

      <ol className="howto-timeline">
        <li className="howto-phase">
          <span className="howto-node"><Clock size={16} /></span>
          <div className="howto-body">
            <h3>{tr('قبل الحصة (5 دقايق)')}</h3>
            <p>{tr(BEFORE)}</p>
          </div>
        </li>
        <li className="howto-phase">
          <span className="howto-node"><Mic size={16} /></span>
          <div className="howto-body">
            <h3>{tr('في الحصة')}</h3>
            <p>{tr(DURING)}</p>
          </div>
        </li>
        <li className="howto-phase">
          <span className="howto-node"><CheckCircle2 size={16} /></span>
          <div className="howto-body">
            <h3>{tr('بعد الحصة')}</h3>
            <ol className="howto-steps">
              {AFTER_STEPS.map((st) => <li key={st}>{tr(st)}</li>)}
            </ol>
          </div>
        </li>
      </ol>
    </Card>

    <div className="howto-grid">
      <Card dir={dir} className="howto-tile">
        <div className="howto-tile-icon"><Target size={18} /></div>
        <h3>{tr('التاسكات اليومية')}</h3>
        <p>{tr(TASKS)}</p>
        <button type="button" className="howto-go" onClick={() => go('/tasks')}>{tr('افتح التاسكات')}</button>
      </Card>
      <Card dir={dir} className="howto-tile">
        <div className="howto-tile-icon"><Headphones size={18} /></div>
        <h3>{tr('الشادوينج')}</h3>
        <p>{tr(SHADOWING)}</p>
        <button type="button" className="howto-go" onClick={() => go('/shadowing')}>{tr('افتح الشادوينج')}</button>
      </Card>
      <Card dir={dir} className="howto-tile">
        <div className="howto-tile-icon"><Gamepad2 size={18} /></div>
        <h3>{tr('ألعاب ومصادر ويلا نتكلم')}</h3>
        <p>{tr(EXTRAS)}</p>
        <span className="howto-go-row">
          <button type="button" className="howto-go" onClick={() => go('/play')}>{tr('افتح الألعاب')}</button>
          <button type="button" className="howto-go" onClick={() => go('/yalla-netkellem')}><MessageCircle size={13} /> {tr('ويلا نتكلم')}</button>
        </span>
      </Card>
    </div>

    <Card dir={dir} className="howto-more">
      <div className="brief-kicker"><Sparkles size={14} /> {tr('لو عايز أكتر')}</div>
      <h2>{tr('تطوّر أكتر')}</h2>
      <p>{tr('لو السيشن فيها تاب «تطوّر أكتر»، هتلاقي فيه كلمات زيادة، وفقرة بأسئلتها، وتمارين كلام، وروابط يوتيوب تسمع منها إنجليزي حقيقي. وتقدر تسجّل ريكورد لإجابتك تحت كل سؤال.')}</p>
    </Card>

    <Card dir={dir}>
      <SectionTitle title={tr('أسئلة شائعة')} />
      <div className="faq-list">{FAQ.map((f) => <details key={f.q}><summary>{tr(f.q)}</summary><p>{tr(f.a)}</p></details>)}</div>
    </Card>

    <Card dir={dir}>
      <SectionTitle title={tr('ومتنساش')} />
      <div className="howto-tips">
        {REMEMBER.map((r, i) => (
          <div key={r} className="howto-tip">
            <span className="howto-tip-icon">{[<Repeat size={16} />, <Flame size={16} />, <Mic size={16} />][i]}</span>
            <p>{tr(r)}</p>
          </div>
        ))}
      </div>
      <p className="howto-sign"><strong>{tr('شكرًا ليكم')}</strong><br />Speakozy team<br /><span dir="ltr">anyone can speak English</span></p>
    </Card>
  </div>;
}
