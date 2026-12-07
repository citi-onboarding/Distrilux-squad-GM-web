import { describe, expect, it } from "vitest";

import { env } from "./env";
import { parseEnvironment } from "./schema";

describe("environment", () => {
  it("uses safe public defaults", () => {
    expect(env.VITE_API_URL).toBe("http://localhost:3001");
    expect(parseEnvironment({})).toEqual({
      VITE_APP_NAME: "Distrilux",
      VITE_APP_URL: "http://localhost:5173",
      VITE_API_URL: "http://localhost:3001",
      VITE_APP_ENVIRONMENT: "development",
    });
  });

  it("accepts explicit public values", () => {
    expect(
      parseEnvironment({
        VITE_APP_NAME: "Operations Console",
        VITE_APP_URL: "https://app.example.com",
        VITE_API_URL: "https://api.example.com",
        VITE_APP_ENVIRONMENT: "production",
      }),
    ).toEqual({
      VITE_APP_NAME: "Operations Console",
      VITE_APP_URL: "https://app.example.com",
      VITE_API_URL: "https://api.example.com",
      VITE_APP_ENVIRONMENT: "production",
    });
  });

  it("rejects invalid public values", () => {
    expect(() => parseEnvironment({ VITE_API_URL: "not-a-url" })).toThrow(
      "Invalid environment variables",
    );
  });

  it.each(["development", "test", "production"] as const)(
    "accepts the %s application environment",
    (value) => {
      expect(
        parseEnvironment({ VITE_APP_ENVIRONMENT: value }).VITE_APP_ENVIRONMENT,
      ).toBe(value);
    },
  );

  it.each(["staging", "TEST", "prod", ""])(
    "rejects the application environment %j",
    (value) => {
      expect(() => parseEnvironment({ VITE_APP_ENVIRONMENT: value })).toThrow(
        "Invalid environment variables",
      );
    },
  );
});
