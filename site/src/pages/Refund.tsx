import InfoPage, { Rule } from "@/components/InfoPage";

// Text from the owner's "Speakozy Rules and Policies" guide (section 2).
const Refund = () => (
  <InfoPage title="سياسة الاسترجاع">
    <Rule title="العروض والخصومات">كل الاشتراكات والرسوم المدفوعة في فترات العروض غير قابلة للاسترجاع نهائيًا.</Rule>
    <Rule title="السعر العادي">قيمة الكورس (لو الحجز بالسعر العادي خارج العروض) مابترتجعش إلا قبل بداية الكورس الجديد بمدة لا تقل عن ٧ أيام.</Rule>
    <Rule title="بعد بداية الليفل">بمجرد ما الليفل يبدأ، الطالب ملتزم يكمّله. التوقف بعد بداية الجلسات لأي سبب شخصي معناه إن الليفل بيتحسب مستهلك بالكامل، ومينفعش استرجاع الرسوم أو تحويلها.</Rule>
    <Rule title="إثبات الدفع">لا يتم قبول أي طلب استرداد بدون إثبات دفع.</Rule>
  </InfoPage>
);
export default Refund;
