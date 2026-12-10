module.exports = {
  ci: {
    collect: {
      staticDistDir: ".vercel/output/static",
      isSinglePageApplication: false,
      url: [
        // Intentionally audit the homepage twice to mitigate first-run
        // variance without increasing the number of runs for other routes.
        "http://localhost/",
        "http://localhost/",
        "http://localhost/about/",
        "http://localhost/projects/",
        "http://localhost/projects/turistar/",
        "http://localhost/posts/",
        "http://localhost/posts/engineering-skills-evidence-and-checks/",
      ],
      numberOfRuns: 1,
      settings: {
        chromeFlags: "--no-sandbox",
        emulatedUserAgent:
          "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
        blockedUrlPatterns: [
          "https://gateway.umami.is/*",
          "http://localhost:*/api/views*",
        ],
      },
    },
    assert: {
      assertions: {
        // Target 100, but allow measurement variance in CI.
        "categories:performance": [
          "error",
          {
            minScore: 0.95,
            aggregationMethod: "optimistic",
          },
        ],
        "categories:accessibility": [
          "error",
          {
            minScore: 1,
          },
        ],
        "categories:best-practices": [
          "error",
          {
            minScore: 1,
          },
        ],
        "categories:seo": [
          "error",
          {
            minScore: 1,
          },
        ],
      },
    },
  },
};