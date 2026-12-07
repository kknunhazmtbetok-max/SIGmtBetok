import { getAuthServer } from "@/lib/auth/server";

type AuthRouteContext = {
  params: Promise<{ path: string[] }>;
};

const getHandlers = () => getAuthServer().handler();

export const GET = (request: Request, context: AuthRouteContext) =>
  getHandlers().GET(request, context);

export const POST = (request: Request, context: AuthRouteContext) =>
  getHandlers().POST(request, context);

export const PUT = (request: Request, context: AuthRouteContext) =>
  getHandlers().PUT(request, context);

export const PATCH = (request: Request, context: AuthRouteContext) =>
  getHandlers().PATCH(request, context);

export const DELETE = (request: Request, context: AuthRouteContext) =>
  getHandlers().DELETE(request, context);
