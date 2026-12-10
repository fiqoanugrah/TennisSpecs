import { equipmentDetailRoute } from "@/components/public-editorial";

export const dynamic = "force-dynamic";
const { Page, generateMetadata } = equipmentDetailRoute("GRIP");
export default Page;
export { generateMetadata };
