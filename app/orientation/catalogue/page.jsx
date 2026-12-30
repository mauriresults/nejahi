import AcademicCatalogue from "../../../components/orientation/AcademicCatalogue";
import catalogue from "../../../data/academic/index.json";

export const dynamic = "force-static";
export const metadata = {
  title: "دليل البرامج والمواد الجامعية | MauriResults",
  description: "ابحث في برامج الجامعات والكليات والمعاهد الموريتانية حسب الشهادة والمجال، وتعرف على المواد حسب الفصل الدراسي.",
  alternates: { canonical: "/orientation/catalogue" },
};

export default function CataloguePage() {
  return <AcademicCatalogue catalogue={catalogue} />;
}
