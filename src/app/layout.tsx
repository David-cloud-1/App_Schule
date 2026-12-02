import type { Metadata, Viewport } from "next";
import { Figtree, Inter } from "next/font/google";
import "./globals.css";
import { DepartmentProvider, type DepartmentContextValue } from "@/components/department-provider";
import { getCurrentDepartment, getDepartmentContextValue, isTeacherRequest } from "@/lib/departments-server";
import { NEUTRAL_BRANDING } from "@/lib/departments";
import { WrongAddressBanner } from "@/components/wrong-address-banner";
import { AzubiAnsichtLeiste } from "@/components/azubi-ansicht-leiste";
import { BottomNav } from "@/components/bottom-nav";
import { betriebSpriteSchluessel } from "@/lib/betrieb-sprites";
import { appIconPrefix } from "@/lib/push-client";

const inter = Inter({ subsets: ["latin"] });
// Schrift des Lehrkräfte-Bereichs; die Schülerseite bleibt bei Inter (siehe globals.css)
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", preload: false });

// Titel und Beschreibung kommen aus dem Fachbereich — vor dem Login aus der
// aufgerufenen Adresse, danach aus dem Profil (PROJ-22).
export async function generateMetadata(): Promise<Metadata> {
  const department = await getCurrentDepartment();
  const appName = department?.appName ?? NEUTRAL_BRANDING.appName;
  return {
    title: department?.metaTitle ?? NEUTRAL_BRANDING.appName,
    description: department?.metaDescription ?? "",
    // Installierbar als Home-Bildschirm-App (PROJ-18); das Manifest kommt aus app/manifest.ts
    appleWebApp: { capable: true, title: appName, statusBarStyle: "black" },
    icons: { apple: `/icons/${appIconPrefix(department?.code)}-apple-180.png` },
  };
}

export const viewport: Viewport = {
  themeColor: "#111827",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const value: DepartmentContextValue =
    (await getDepartmentContextValue()) ?? { department: NEUTRAL_BRANDING, examParts: [] };

  const { department } = value;
  const istLehrkraft = await isTeacherRequest();
  // „Mein Betrieb“ gibt es nur für Bereiche mit isometrischen Sprites (PROJ-34)
  const hatBetrieb = betriebSpriteSchluessel(department.code).length > 0;

  return (
    <html lang="de" className={`dark ${figtree.variable}`}>
      <body className={`${inter.className} antialiased`}>
        <DepartmentProvider value={value}>
          {istLehrkraft && <AzubiAnsichtLeiste />}
          <WrongAddressBanner />
          {children}
          <BottomNav hatBetrieb={hatBetrieb} betriebLabel={hatBetrieb ? department.hofShortName : "Shop"} />
        </DepartmentProvider>
      </body>
    </html>
  );
}
