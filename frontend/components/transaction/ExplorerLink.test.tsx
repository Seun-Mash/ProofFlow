import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ExplorerLink } from "./ExplorerLink";
import { deployment } from "@/lib/contract";

describe("ExplorerLink", () => {
  it("links to the explorer origin from the deployment manifest, not a hardcoded host", () => {
    const hash = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58" as const;
    render(<ExplorerLink hash={hash} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", `${new URL(deployment.explorerUrl).origin}/tx/${hash}`);
  });

  it("shortens the displayed hash", () => {
    const hash = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58" as const;
    render(<ExplorerLink hash={hash} />);
    expect(screen.getByRole("link").textContent).toBe("0x842e…ca58");
  });
});
