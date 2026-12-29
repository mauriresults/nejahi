import "./forgot-number.css";
import HomeApplication from "../components/home/HomeApplication";
import HomeDeferredEnhancements from "../components/home/HomeDeferredEnhancements";
import PublicDataFetchBridge from "../components/layout/PublicDataFetchBridge";

export default function HomePage() {
  return (
    <>
      <PublicDataFetchBridge />
      <HomeApplication />
      <HomeDeferredEnhancements />
    </>
  );
}
