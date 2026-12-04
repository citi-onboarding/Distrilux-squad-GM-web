import { http, HttpResponse, type JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import {
  ACTIVE_PROFILE,
  customerListBody,
} from "@/app/testing/customer-fixtures";
import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { fetchCustomerProfile, fetchCustomers } from "../api/customers-api";

const API_BASE_URL = "http://localhost:3001";
// Built per test: the client keeps the `fetch` it sees when created, and MSW
// only replaces `fetch` once the server starts listening.
function newClient() {
  return createApiClient({ baseUrl: API_BASE_URL });
}

function captureRequests(path: string, body: JsonBodyType) {
  const urls: URL[] = [];
  server.use(
    http.get(`${API_BASE_URL}${path}`, ({ request }) => {
      urls.push(new URL(request.url));
      return HttpResponse.json(body);
    }),
  );
  return urls;
}

describe("customers API", () => {
  it("sends the search text and the page", async () => {
    const urls = captureRequests("/api/v1/customers", customerListBody());

    const page = await fetchCustomers(newClient(), {
      busca: "atacado",
      pagina: 2,
    });

    expect(urls[0]?.searchParams.get("q")).toBe("atacado");
    expect(urls[0]?.searchParams.get("page")).toBe("2");
    expect(page.customers).toHaveLength(2);
    expect(page.customers[1]?.availableCents).toBeNull();
  });

  it("sends no q when there is no search text", async () => {
    const urls = captureRequests("/api/v1/customers", customerListBody());

    await fetchCustomers(newClient(), { busca: "", pagina: 1 });

    expect(urls[0]?.searchParams.has("q")).toBe(false);
    expect(urls[0]?.searchParams.get("page")).toBe("1");
  });

  it("encodes the customer code in the path", async () => {
    const urls = captureRequests("/api/v1/customers/*", ACTIVE_PROFILE);

    const profile = await fetchCustomerProfile(newClient(), "C 01/2");

    expect(urls[0]?.pathname).toBe("/api/v1/customers/C%2001%2F2");
    expect(profile.credit.availableCents).toBe(3430000);
  });

  it("rejects amounts that are not integer cents", async () => {
    captureRequests("/api/v1/customers/C0001", {
      ...ACTIVE_PROFILE,
      credit: { ...ACTIVE_PROFILE.credit, limitCents: 50000.5 },
    });

    await expect(
      fetchCustomerProfile(newClient(), "C0001"),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("keeps the status of a refused profile", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/customers/C0009`, () =>
        HttpResponse.json(
          { status: 403, detail: "Este registro é de outra carteira." },
          { status: 403 },
        ),
      ),
    );

    const failure = fetchCustomerProfile(newClient(), "C0009");

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 403 });
  });
});
