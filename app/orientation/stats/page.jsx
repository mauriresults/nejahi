import OrientationStats from "../../../components/orientation/OrientationStats";
import summary from "../../../data/academic/orientation-stats.json";
export const dynamic = "force-static";
export const metadata = { title: "إحصاءات التوجيه الرسمية | MauriResults", alternates: {canonical:"/orientation/stats"} };
export default function Page(){return <OrientationStats summaries={summary}/>;}
