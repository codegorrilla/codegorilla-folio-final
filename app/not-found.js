import { NotFoundScene } from "@/components/anim/NotFoundScene";

export const metadata = {
  title: "404 — Page Not Found | CodeGorrilla",
  description: "The requested page could not be found.",
};

export default function NotFound() {
  return <NotFoundScene />;
}
