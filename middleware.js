import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Everything except Clerk's own sign-in/sign-up pages requires a logged-in
// user. This runs before every request, so there's no path in the app
// (page or API route) that skips the check.
const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware((auth, req) => {
  if (!isPublicRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
