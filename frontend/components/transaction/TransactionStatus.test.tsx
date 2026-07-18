import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TransactionStatus } from "./TransactionStatus";

describe("TransactionStatus", () => {
  it("renders nothing for the idle state", () => {
    const { container } = render(<TransactionStatus state="idle" errorMessage={null} hash={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a plain-language label for a non-error state", () => {
    render(<TransactionStatus state="confirming" errorMessage={null} hash={undefined} />);
    expect(screen.getByRole("status")).toHaveTextContent("Confirming on-chain…");
  });

  it("prefers the decoded error message over the generic state label when both exist", () => {
    render(
      <TransactionStatus
        state="reverted"
        errorMessage="This action isn't available in the agreement's current state."
        hash={undefined}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "This action isn't available in the agreement's current state.",
    );
  });

  it("only renders an explorer link once a transaction hash exists", () => {
    const { rerender } = render(<TransactionStatus state="submitted" errorMessage={null} hash={undefined} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(
      <TransactionStatus
        state="submitted"
        errorMessage={null}
        hash="0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58"
      />,
    );
    expect(screen.getByRole("link")).toBeInTheDocument();
  });
});
