import { describe, expect, test } from "vitest";
import * as liveRoute from "@/app/api/live/route";
import * as fleetRoute from "@/app/api/fleet/route";
import * as reportRoute from "@/app/api/reports/generate/route";

describe("route handler contracts", () => {
  test("core HTTP entrypoints export route handlers", () => {
    expect(typeof liveRoute.GET).toBe("function");
    expect(typeof fleetRoute.GET).toBe("function");
    expect(typeof reportRoute.POST).toBe("function");
  });
});
