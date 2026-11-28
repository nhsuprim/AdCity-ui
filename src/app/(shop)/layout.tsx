import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MetaPixel from "@/components/shared/MetaPixel";
import GoogleTagManager from "@/components/shared/GoogleTagManager";

// Public site — tracking শুধু এখানে (admin panel-এর visit Meta/GTM-এ যায় না)
const ShopLayout = ({ children }: { children: React.ReactNode }) => (
    <>
        <GoogleTagManager />
        <MetaPixel />
        <div className="flex min-h-dvh flex-col">
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
        </div>
    </>
);

export default ShopLayout;
