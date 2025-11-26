// Convex Auth Configuration
// This file configures Clerk authentication for Convex

export default {
  providers: [
    {
      domain: process.env.CLERK_ISSUER_URL,
      applicationID: "convex",
    },
  ],
};

