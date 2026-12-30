import OrientationHub from "../../components/orientation/OrientationHub";
import { buildAcademicDirectory } from "../../lib/academicDirectory.mjs";
import groups from "../../data/academic/groups.json";
import catalogue from "../../data/academic/index.json";


export const dynamic = "force-static";

export const metadata = {
  title: "التوجيه الجامعي في موريتانيا",
  description:
    "دليل سريع للجامعات والمعاهد والكليات والتخصصات والمواد وآخر معدلات التوجيه، مع البحث في المؤسسات والتخصصات والمقارنة حسب شعبة الباك والمعدل.",
  alternates: {
    canonical: "/orientation",
  },
  openGraph: {
    title: "دليل التوجيه الجامعي | MauriResults",
    description: "استكشف الجامعات والمعاهد والكليات والتخصصات والمواد وآخر معدلات التوجيه في موريتانيا.",
    url: "/orientation",
    type: "website",
  },
};

const directory = buildAcademicDirectory(catalogue,groups);

export default function OrientationPage() {
  return <OrientationHub directory={directory} catalogueSummary={{ institutions: catalogue.institutions.length, programmes: catalogue.programmes.length, curricula: catalogue.programmes.filter(p=>p.subjectCount>0).length }} />;
}
