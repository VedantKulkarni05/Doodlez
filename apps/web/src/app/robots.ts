import { robotsPolicy } from "@/lib/site-seo";

export const dynamic = "force-static";
export default function robots() {
  return robotsPolicy();
}
