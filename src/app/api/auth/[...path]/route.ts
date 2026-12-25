import { getAuthServer } from "@/lib/auth/server";

const handler = async (request: Request) => (await getAuthServer()).handler(request);

export { handler as GET, handler as POST };
