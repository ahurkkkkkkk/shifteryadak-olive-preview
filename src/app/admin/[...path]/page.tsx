// Author: @mabae / ahura
import AdminSectionPage from "../section-page";

type AdminSectionRouteProps = {
  params: Promise<{ path: string[] }>;
};

export async function generateMetadata({ params }: AdminSectionRouteProps) {
  const { path } = await params;
  return {
    title: (path.at(-1) ?? "مدیریت").replaceAll("-", " "),
    robots: { index: false, follow: false },
  };
}

export default async function AdminSectionRoute({ params }: AdminSectionRouteProps) {
  const { path } = await params;
  return <AdminSectionPage path={path} />;
}
