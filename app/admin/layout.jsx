import Link from "next/link";
import "./admin-ui.css";

export const metadata = {
  title: "Administration",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }) {
  return (
    <div className="mr-admin" dir="rtl">
      <nav className="mr-admin-nav" aria-label="أقسام الإدارة">
        <Link href="/admin" prefetch={false}>المحتوى</Link>
        <Link href="/admin/results" prefetch={false}>النتائج</Link>
        <Link href="/admin/alerts" prefetch={false}>الإشعارات</Link>
        <Link href="/" prefetch={false}>الموقع ↗</Link>
      </nav>
      {children}
    </div>
  );
}
