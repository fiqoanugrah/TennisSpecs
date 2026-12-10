import { equipmentDetailRoute } from "@/components/public-editorial";

export const dynamic = "force-dynamic";
const { Page, generateMetadata } = equipmentDetailRoute("ACCESSORY");
export default Page;
export { generateMetadata };
