import { Link } from "react-router-dom";
import { MessageCircle, Mail } from "lucide-react";
import { waLink, mailLink, CONTACT_EMAIL } from "../../../src/lib/contact";

const SiteFooter = () => (
  <footer className="site-footer border-t border-border bg-secondary/30 mt-8 pt-8 pb-10 px-4">
    <div className="container mx-auto max-w-5xl">
      <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-bold list-none p-0 m-0">
        <li>
          <a href={waLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-primary transition-colors">
            <MessageCircle className="w-4 h-4" /> واتساب
          </a>
        </li>
        <li>
          <a href={mailLink()} className="inline-flex items-center gap-2 hover:text-primary transition-colors" title={CONTACT_EMAIL}>
            <Mail className="w-4 h-4" /> إيميل
          </a>
        </li>
        <li><Link to="/refund" className="hover:text-primary transition-colors">سياسة الاسترجاع</Link></li>
        <li><Link to="/terms" className="hover:text-primary transition-colors">الشروط والأحكام</Link></li>
        <li><Link to="/faq" className="hover:text-primary transition-colors">الأسئلة الشائعة</Link></li>
      </ul>
    </div>
  </footer>
);

export default SiteFooter;
