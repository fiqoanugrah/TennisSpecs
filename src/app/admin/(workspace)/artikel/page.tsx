import { EditorialAdminList } from "../editorial-ui";

export const metadata = { title: `Kelola artikel` };

export default function Page() {
  return <EditorialAdminList kind="artikel" />;
}
