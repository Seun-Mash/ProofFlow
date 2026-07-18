import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AgreementCard } from "./AgreementCard";
import { AGREEMENT_STATUS } from "@/types/agreement";
import type { Agreement } from "@/types/agreement";

const baseAgreement: Agreement = {
  id: 42n,
  projectTitle: "Landing page redesign",
  freelancer: "0x9213960773664CE0C9916B2600a9d05638Ac9852",
  client: "0xB3F4B99E4dF9e9817Da67b33e75B49B2F01bf690",
  amount: 2_000_000_000_000_000_000n,
  deadline: 4_102_444_800n,
  deliveryURI: "",
  revisionURI: "",
  status: AGREEMENT_STATUS.Funded,
  createdAt: 1n,
  fundedAt: 2n,
  submittedAt: 0n,
  completedAt: 0n,
};

describe("AgreementCard", () => {
  it("renders the project title, amount, and status from the agreement — never placeholders", () => {
    render(<AgreementCard agreement={baseAgreement} role="freelancer" />);
    expect(screen.getByText("Landing page redesign")).toBeInTheDocument();
    expect(screen.getByText("2 MON")).toBeInTheDocument();
    expect(screen.getByText("Milestone funded")).toBeInTheDocument();
  });

  it("links to the agreement's own detail page derived from its id", () => {
    render(<AgreementCard agreement={baseAgreement} role="freelancer" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/agreements/42");
  });

  it("labels a dual role distinctly from a single role", () => {
    render(<AgreementCard agreement={baseAgreement} role="both" />);
    expect(screen.getByText("Freelancer & client")).toBeInTheDocument();
  });

  it("shows honest engagement copy and never claims the client opened a delivery", () => {
    render(
      <AgreementCard
        agreement={{ ...baseAgreement, status: AGREEMENT_STATUS.Submitted, deliveryURI: "ipfs://delivery" }}
        role="freelancer"
      />,
    );
    expect(screen.getByText("Delivered — awaiting client review.")).toBeInTheDocument();
    expect(screen.queryByText(/seen|opened/i)).not.toBeInTheDocument();
  });

  it("shows the stored completion time with client approval", () => {
    render(
      <AgreementCard
        agreement={{ ...baseAgreement, status: AGREEMENT_STATUS.Completed, completedAt: 1_735_689_600n }}
        role="freelancer"
      />,
    );
    expect(screen.getByText("Client approved — payment released")).toBeInTheDocument();
    expect(screen.getByText(/Recorded/i)).toBeInTheDocument();
  });

  it("shows revision engagement without inventing a timestamp the card did not fetch", () => {
    render(
      <AgreementCard
        agreement={{ ...baseAgreement, status: AGREEMENT_STATUS.RevisionRequested, submittedAt: 9n }}
        role="freelancer"
      />,
    );
    expect(screen.getByText("Client reviewed and requested changes")).toBeInTheDocument();
    expect(screen.queryByText(/Recorded/i)).not.toBeInTheDocument();
  });

  it("marks every card deadline as not enforced onchain", () => {
    render(<AgreementCard agreement={baseAgreement} role="freelancer" />);
    expect(screen.getByText(/not enforced onchain/i)).toBeInTheDocument();
  });
});
