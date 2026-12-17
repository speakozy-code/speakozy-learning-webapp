import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/hooks/useScrollReveal";
import { CheckCircle, Loader2, MessageCircle } from "lucide-react";
import { SESSIONS, WEEKS, GROUP_MIN, GROUP_MAX, REPLY_WINDOW_HOURS, VIP_STANDARD_PRICE, VIP_PREMIUM_PRICE, arNum, currentPrice } from "../../../src/lib/offer";
import { CONTACT_WHATSAPP, waLink } from "../../../src/lib/contact";

const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbzWL4xRaOapkOXp0o5rGD5dYRgKE6YT0jwzUq3BgQoVbc1bY0pUZJRsHiwLGvasOqiQoQ/exec";

const GROUP = "البرنامج الجماعي";
const VIP_STD = "VIP Standard";
const VIP_PRO = "VIP Premium";
/** What the student pays for the chosen package (read from the shared constants — never typed here). */
const priceFor = (course: string) => (course === VIP_STD ? VIP_STANDARD_PRICE : course === VIP_PRO ? VIP_PREMIUM_PRICE : currentPrice());
const detailsFor = (course: string) =>
  course === GROUP
    ? `${arNum(WEEKS)} أسابيع · ${arNum(SESSIONS)} سيشنات · ساعتين للسيشن · من ${arNum(GROUP_MIN)} لـ${arNum(GROUP_MAX)} طلاب`
    : course === VIP_STD ? "VIP Mentorship — Standard (٦٠ دقيقة)" : "VIP Mentorship — Premium (٩٠ دقيقة)";

const RegistrationForm = () => {
  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", course: "", level: "", notes: "",
  });
  const [phoneError, setPhoneError] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ph = formData.phone.replace(/[\s-]/g, "");
    if (!/^(01[0125]\d{8}|\+[1-9]\d{7,14})$/.test(ph)) {
      setPhoneError("لو رقمك مصري اكتبه 01XXXXXXXXX، ولو من دولة تانية لازم يبدأ بـ + وكود الدولة (مثال: +966501234567)");
      return;
    }
    setPhoneError("");
    setStatus("loading");

    try {
      await fetch(SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, price: priceFor(formData.course) }),
      });
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const inputClass =
    "w-full bg-secondary border border-border rounded-lg p-3.5 text-foreground focus:ring-2 focus:ring-primary focus:border-primary/50 focus:outline-none transition-all duration-300";

  if (status === "success") {
    return (
      <section id="register" className="py-12 px-4">
        <div className="container mx-auto max-w-2xl">
          <Reveal>
            <div className="bg-card border border-primary/30 rounded-2xl p-12 text-center shadow-xl shadow-primary/5">
              <div className="flex justify-center mb-6">
                <CheckCircle className="w-20 h-20 text-primary animate-pulse" />
              </div>
              <h2 className="text-3xl font-black mb-4 text-primary">وصلنا طلبك.</h2>
              <div className="text-muted-foreground text-lg leading-relaxed mb-8 space-y-3">
                <p>
                  اللي هتدفعه: <span className="text-foreground font-bold">{arNum(priceFor(formData.course))} جنيه</span>
                  {" — "}{detailsFor(formData.course)}
                </p>
                <p>
                  هيوصلك على واتساب على الرقم <span className="text-primary font-bold" dir="ltr">{formData.phone}</span>{" "}
                  لينك الدفع خلال {arNum(REPLY_WINDOW_HOURS)} ساعة، وهنأكد معاك الميعاد قبل أول سيشن.
                </p>
                <p>
                  لو محتاج تكلمنا: <a href={waLink()} target="_blank" rel="noopener noreferrer" className="text-primary font-bold underline" dir="ltr">+{CONTACT_WHATSAPP}</a>
                </p>
              </div>
              <a
                href={waLink(`طلب جديد من موقع Speakozy\nالاسم: ${formData.name}\nالباقة: ${formData.course}\nالسعر: ${arNum(priceFor(formData.course))} جنيه\nالموبايل: ${formData.phone}\nالإيميل: ${formData.email}\nالمستوى: ${formData.level}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-green-500 text-white font-bold py-4 mb-6 hover:bg-green-600 transition-colors"
              >
                <MessageCircle className="w-5 h-5" /> ابعت ملخص الطلب على واتساب
              </a>
              <button
                onClick={() => {
                  setStatus("idle");
                  setFormData({ name: "", email: "", phone: "", course: "", level: "", notes: "" });
                }}
                className="text-sm text-muted-foreground underline hover:text-primary transition-colors"
              >
                تسجيل طلب جديد
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  return (
    <section id="register" className="py-12 px-4">
      <div className="container mx-auto max-w-2xl">
        <Reveal>
          <div className="text-center mb-10 md:mb-14">
            <span className="inline-block text-primary font-bold text-sm tracking-wider mb-3 bg-primary/10 px-4 py-1.5 rounded-full">
              بادر بالتسجيل
            </span>
            <h2 className="text-3xl md:text-5xl font-black mb-4">سجّل الآن وابدأ رحلتك</h2>
            <p className="text-muted-foreground text-center max-w-2xl mx-auto text-lg leading-relaxed">املا النموذج ده وهنتواصل معاك</p>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border rounded-xl p-8 md:p-10">

            <div>
              <label className="block text-sm font-bold mb-2">الاسم *</label>
              <input
                required
                placeholder="مثال: أحمد محمد"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">الإيميل *</label>
              <input
                required
                type="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">رقم الموبايل (واتساب) *</label>
              <input
                required
                dir="ltr"
                placeholder="01XXXXXXXXX أو +966501234567"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className={inputClass}
              />
              {phoneError && <p className="text-sm text-red-500 mt-2">{phoneError}</p>}
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">الباقة *</label>
              <select
                required
                value={formData.course}
                onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                className={inputClass}
              >
                <option value="">اختار برنامج...</option>
                <option value={GROUP}>{`البرنامج الجماعي (Group) — ${arNum(currentPrice())} جنيه`}</option>
                <option value={VIP_STD}>{`VIP Mentorship — Standard (٦٠ دقيقة) — ${arNum(VIP_STANDARD_PRICE)} جنيه`}</option>
                <option value={VIP_PRO}>{`VIP Mentorship — Premium (٩٠ دقيقة) — ${arNum(VIP_PREMIUM_PRICE)} جنيه`}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">المستوى *</label>
              <select
                required
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                className={inputClass}
              >
                <option value="">اختار مستواك...</option>
                <option value="مبتدئ (A1-A2)">مبتدئ (A1-A2)</option>
                <option value="متوسط (B1-B2)">متوسط (B1-B2)</option>
                <option value="متقدم (C1-C2)">متقدم (C1-C2)</option>
                <option value="مش متأكد">مش متأكد</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">معلومات إضافية</label>
              <textarea
                placeholder="أي حاجة تانية عايز تعرفنا بيها..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className={`${inputClass} min-h-[100px]`}
              />
            </div>

            {status === "error" && (
              <p className="text-destructive text-sm text-center font-medium">
                ❌ حصل خطأ، جرب تاني أو تواصل معانا على واتساب.
              </p>
            )}

            {formData.course && (
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
                <p className="font-bold">اللي هتدفعه: {arNum(priceFor(formData.course))} جنيه</p>
                <p className="text-sm text-muted-foreground mt-1">{detailsFor(formData.course)}</p>
              </div>
            )}
            <p className="text-sm text-muted-foreground text-center">هتترد عليك على واتساب خلال {arNum(REPLY_WINDOW_HOURS)} ساعة.</p>

            <Button
              variant="hero"
              size="lg"
              className="w-full text-lg py-7"
              type="submit"
              disabled={status === "loading"}
            >
              {status === "loading" ? (
                <span className="flex items-center gap-2 justify-center">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  جاري الإرسال...
                </span>
              ) : (
                "ابدأ رحلتك الآن ←"
              )}
            </Button>

          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default RegistrationForm;
