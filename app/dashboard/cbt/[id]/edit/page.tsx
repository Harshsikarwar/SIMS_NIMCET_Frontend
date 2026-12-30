import CBTForm from "@/components/dashboard/cbt/CBTForm";

interface EditCBTPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCBTPage({ params }: EditCBTPageProps) {
  const { id } = await params;
  return <CBTForm mode="edit" testId={Number(id)} />;
}
