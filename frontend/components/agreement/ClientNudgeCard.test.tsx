import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AGREEMENT_STATUS, type Agreement } from "@/types/agreement";
import { buildNudgeMessage, ClientNudgeCard } from "./ClientNudgeCard";

const agreement: Agreement = {
  id: 42n,
  projectTitle: "Landing page redesign",
  freelancer: "0x9213960773664CE0C9916B2600a9d05638Ac9852",
  client: "0xB3F4B99E4dF9e9817Da67b33e75B49B2F01bf690",
  amount: 2_000_000_000_000_000_000n,
  deadline: 4_102_444_800n,
  deliveryURI: "ipfs://proof-flow-delivery-v3",
  revisionURI: "",
  status: AGREEMENT_STATUS.Submitted,
  createdAt: 1n,
  fundedAt: 2n,
  submittedAt: 3n,
  completedAt: 0n,
};

describe("ClientNudgeCard", () => {
  it("builds its message entirely from the agreement and current agreement URL", () => {
    const message = buildNudgeMessage(agreement, "https://proof.example/agreements/42");
    expect(message).toContain("Landing page redesign");
    expect(message).toContain("https://proof.example/agreements/42");
    expect(message).toContain("ipfs://proof-flow-delivery-v3");
  });

  it("offers editable copy/share helpers while stating that ProofFlow sends nothing", async () => {
    const user = userEvent.setup();
    render(<ClientNudgeCard agreement={agreement} />);

    const message = screen.getByLabelText("Message");
    await waitFor(() =>
      expect((message as HTMLTextAreaElement).value).toContain("http://localhost:3000/agreements/42"),
    );
    expect(screen.getByRole("button", { name: /copy message/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copy link/i })).toBeInTheDocument();
    expect(screen.getByText(/ProofFlow sends nothing on your behalf/i)).toBeInTheDocument();

    await user.clear(message);
    await user.type(message, "Please review the milestone.");

    expect(screen.getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute(
      "href",
      expect.stringContaining(encodeURIComponent("Please review the milestone.")),
    );
    expect(screen.getByRole("link", { name: "Open email" })).toHaveAttribute(
      "href",
      expect.stringContaining(encodeURIComponent("Please review the milestone.")),
    );
  });
});
