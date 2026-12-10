import { EquipmentDirectory } from "@/components/public-editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Perlengkapan tenis",
  description: "Katalog raket, senar, sepatu, grip, dan aksesori tenis.",
  path: "/equipment",
});

export default EquipmentDirectory;
