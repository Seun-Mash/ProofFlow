import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DeliveryLink } from "./DeliveryLink";

describe("DeliveryLink", () => {
  it("renders nothing for an empty value", () => {
    const { container } = render(<DeliveryLink value="" label="Deliverable" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders an anchor for an http(s) URL", () => {
    render(<DeliveryLink value="https://example.com/deliverable.zip" label="Deliverable" />);
    const link = screen.getByRole("link", { name: "Deliverable" });
    expect(link).toHaveAttribute("href", "https://example.com/deliverable.zip");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("renders plain text for a non-URL reference, since delivery references are free-text on-chain", () => {
    render(<DeliveryLink value="See attached hard drive" label="Deliverable" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("See attached hard drive")).toBeInTheDocument();
  });

  it("does not linkify a non-http protocol", () => {
    render(<DeliveryLink value="ftp://example.com/file" label="Deliverable" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
