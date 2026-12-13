import HomeClient from "./HomeClient";
import { loadLogoStrip } from "@/lib/logoStrip";

/** La cinta de logos se arma al construir la página con lo que haya en public/logos/. */
export default function Home() {
  return <HomeClient strip={loadLogoStrip()} />;
}
