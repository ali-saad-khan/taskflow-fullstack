import { ApiError } from "@/api";
import { toFormError } from "@/ui/errors";

describe("toFormError", () => {
  it("maps a 422 to per-field messages with no form-level message", () => {
    const e = new ApiError(422, "validation_failed", "bad", { name: ["required", "too long"] });
    expect(toFormError(e)).toEqual({ message: null, fields: { name: "required" } });
  });

  it("gives readable messages for network, throttle and access errors", () => {
    expect(toFormError(new ApiError(0, "network_error", "x")).message).toMatch(/reach the server/);
    expect(toFormError(new ApiError(429, "too_many", "x")).message).toMatch(/Too many attempts/);
    expect(toFormError(new ApiError(403, "forbidden", "x")).message).toMatch(/do not have access/);
    expect(toFormError(new ApiError(404, "not_found", "x")).message).toMatch(/no longer exists/);
    expect(
      toFormError(new ApiError(401, "invalid_credentials", "Invalid credentials.")).message,
    ).toBe("Invalid credentials.");
  });

  it("handles unknown errors", () => {
    expect(toFormError(new Error("boom")).message).toMatch(/Something went wrong/);
  });
});
