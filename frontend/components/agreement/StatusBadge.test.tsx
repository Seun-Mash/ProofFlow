import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "./StatusBadge";
import { AGREEMENT_STATUS } from "@/types/agreement";
import { AGREEMENT_STATUS_LABELS } from "@/lib/status";

describe("StatusBadge", () => {
  it("renders the phrase and an icon for each of the six statuses", () => {
    for (const status of Object.values(AGREEMENT_STATUS)) {
      const { container, unmount } = render(<StatusBadge status={status} />);
      expect(screen.getByText(AGREEMENT_STATUS_LABELS[status])).toBeInTheDocument();
      expect(container.querySelector("svg")).toBeInTheDocument();
      unmount();
    }
  });

  it("uses the single Completed phrase for approval and payment release", () => {
    render(<StatusBadge status={AGREEMENT_STATUS.Completed} />);
    expect(screen.getByText("Client approved — payment released")).toBeInTheDocument();
  });

  it("renders the cancelled phrase distinctly from Completed", () => {
    render(<StatusBadge status={AGREEMENT_STATUS.Cancelled} />);
    expect(screen.getByText("Agreement cancelled")).toBeInTheDocument();
    expect(screen.queryByText("Client approved — payment released")).not.toBeInTheDocument();
  });
});
