// Keep the error shell independent of loader data and the full locale bundle.
// Regression tests check these emergency English strings against the dictionary.
export const rootFallbackCopy = {
  common: {
    status: { loading: "Loading…", loadingIndicator: "Loading…" },
    actions: {
      backToHome: "Back to home",
      signIn: "Sign In",
      goHome: "Go home",
      reloadPage: "Reload page",
    },
    messages: {
      unauthorized: "Unauthorized",
      forbidden: "Forbidden",
      tooManyRequests: "Too many requests",
      invalidRequest: "Invalid request",
      methodNotAllowed: "Method not allowed",
      profileIncomplete: "Profile incomplete",
      patientIdRequired: "Patient ID is required.",
    },
  },
  errors: {
    generic: "An error occurred",
    operationFailed: "Operation failed",
    boundary: {
      stackTrace: "Stack trace",
      title: "Oops! Something went wrong",
      notFoundTitle: "Page not found.",
      unexpectedDetail: "An unexpected error occurred. Please try again.",
    },
  },
  notFound: {
    title: "Not found",
    pageNotFoundDetail: "The requested page could not be found.",
  },
};
