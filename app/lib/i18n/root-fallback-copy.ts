// Keep the error shell independent of loader data and the full locale bundle.
// Regression tests check these emergency English strings against the dictionary.
export const rootFallbackCopy = {
  common: {
    status: { loading: "Loading…", loadingIndicator: "Loading…" },
    actions: { backToHome: "Back to home", signIn: "Sign In" },
    messages: { unauthorized: "Unauthorized", forbidden: "Forbidden" },
  },
  errors: {
    boundary: {
      title: "Oops! Something went wrong",
      notFoundTitle: "Page not found.",
      unexpectedDetail: "An unexpected error occurred. Please try again.",
    },
  },
  notFound: { pageNotFoundDetail: "The requested page could not be found." },
};
