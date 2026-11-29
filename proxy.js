import { kemaskiniSesi } from "@/lib/supabase/proxy";

export async function proxy(request) {
  return await kemaskiniSesi(request);
}

export const config = {
  matcher: [
    "/((?!_next/|__nextjs|favicon\\.ico|sw\\.js|manifest\\.webmanifest|manifest\\.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff|woff2)$).*)",
  ],
};