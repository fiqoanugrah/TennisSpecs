import { EquipmentDirectory } from "@/components/public-editorial";
import { equipmentCategories } from "@/data/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
const category = equipmentCategories.ACCESSORY;
export const metadata = pageMetadata({ title: category.label, description: category.description, path: "/accessories" });

export default function Page(props: Parameters<typeof EquipmentDirectory>[0]) {
  return <EquipmentDirectory {...props} category="ACCESSORY" />;
}
