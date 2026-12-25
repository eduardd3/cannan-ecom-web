import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

//  Testing Library only unmounts between tests on its own when Vitest's
//  globals are on, and they aren't here.
afterEach(() => {
  cleanup();
});
