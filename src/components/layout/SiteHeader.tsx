import { getCatalog } from "@/lib/data/catalog";
import { menuSections } from "@/lib/nav-menu";
import { getNavigation, getPaymentPromos, getSettings, getTopbarMessages } from "@/lib/data/layout";
import { InstallmentsBar } from "./InstallmentsBar";
import { MainBar } from "./MainBar";
import { SectionNav } from "./SectionNav";

/** Header fijo de tres niveles: cuotas (azul) · barra principal (roja) · secciones (blanca). */
export async function SiteHeader() {
  const [sections, promos, messages, settings, catalog] = await Promise.all([
    getNavigation(),
    getPaymentPromos(),
    getTopbarMessages(),
    getSettings(),
    getCatalog(),
  ]);

  return (
    <header className="sticky top-0 z-40">
      <InstallmentsBar promos={promos} messages={messages} />
      <MainBar sections={sections} settings={settings} />
      {/* Los bloques promocionales que llevan a secciones sin productos no se muestran */}
      <SectionNav sections={menuSections(sections, catalog)} />
    </header>
  );
}
