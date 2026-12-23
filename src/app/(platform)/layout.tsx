import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import GuestAccessNotice from "@/components/GuestAccessNotice";
import { PlatformNav } from "@/components/platform/PlatformUI";

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#050508", color: "white" }}>
      <Navigation />
      <main className="flex-1 pt-20">
        <PlatformNav />
        <GuestAccessNotice />
        {children}
      </main>
      <Footer />
    </div>
  );
}
