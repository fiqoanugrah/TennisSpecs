import { EquipmentDirectory } from "@/components/public-editorial";
import { equipmentCategories } from "@/data/editorial";
import { pageMetadata } from "@/server/seo";

export const dynamic = "force-dynamic";
const category = equipmentCategories.STRING;
export const metadata = pageMetadata({ title: category.label, description: category.description, path: "/strings" });

export default function Page(props: Parameters<typeof EquipmentDirectory>[0]) {
  return <EquipmentDirectory {...props} category="STRING" />;
}
