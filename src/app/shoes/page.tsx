import { EquipmentDirectory } from "@/components/public-editorial";
import { equipmentCategories } from "@/data/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
const category = equipmentCategories.SHOE;
export const metadata = pageMetadata({ title: category.label, description: category.description, path: "/shoes" });

export default function Page(props: Parameters<typeof EquipmentDirectory>[0]) {
  return <EquipmentDirectory {...props} category="SHOE" />;
}
