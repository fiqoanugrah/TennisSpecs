import { equipmentDetailRoute } from "@/components/public-editorial";

export const dynamic = "force-dynamic";
const { Page, generateMetadata } = equipmentDetailRoute("STRING");
export default Page;
export { generateMetadata };
