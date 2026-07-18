import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateAgreementForm } from "./CreateAgreementForm";

const FREELANCER_ADDRESS = "0x9213960773664CE0C9916B2600a9d05638Ac9852";
const CLIENT_ADDRESS = "0xB3F4B99E4dF9e9817Da67b33e75B49B2F01bf690";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("wagmi", () => ({
  useConnection: () => ({ address: FREELANCER_ADDRESS }),
}));

const executeMock = vi.fn();
const createAgreementActionArgs: unknown[] = [];
let actionState: {
  state: string;
  errorMessage: string | null;
  hash: string | undefined;
  execute: typeof executeMock;
  reset: () => void;
};

vi.mock("@/hooks/useAgreementActions", () => ({
  useCreateAgreementAction: (params: unknown) => {
    createAgreementActionArgs.push(params);
    return actionState;
  },
}));

function futureDateInputValue(): string {
  const future = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  return future.toISOString().slice(0, 10);
}

async function fillValidForm() {
  await userEvent.type(screen.getByLabelText("Project title"), "Landing page redesign");
  await userEvent.type(screen.getByLabelText("Client wallet address"), CLIENT_ADDRESS);
  await userEvent.type(screen.getByLabelText("Milestone amount (MON)"), "1.5");
  await userEvent.type(screen.getByLabelText("Deadline"), futureDateInputValue());
}

beforeEach(() => {
  vi.clearAllMocks();
  createAgreementActionArgs.length = 0;
  actionState = { state: "idle", errorMessage: null, hash: undefined, execute: executeMock, reset: vi.fn() };
});

describe("CreateAgreementForm", () => {
  it("does not show validation errors before the user attempts to submit", () => {
    render(<CreateAgreementForm />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows validation errors and does not execute when submitted while invalid", async () => {
    render(<CreateAgreementForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create agreement" }));

    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("rejects a client address equal to the connected (freelancer) wallet", async () => {
    render(<CreateAgreementForm />);
    await userEvent.type(screen.getByLabelText("Project title"), "Landing page redesign");
    await userEvent.type(screen.getByLabelText("Client wallet address"), FREELANCER_ADDRESS);
    await userEvent.type(screen.getByLabelText("Milestone amount (MON)"), "1.5");
    await userEvent.type(screen.getByLabelText("Deadline"), futureDateInputValue());
    await userEvent.click(screen.getByRole("button", { name: "Create agreement" }));

    expect(executeMock).not.toHaveBeenCalled();
    expect(screen.getByText(/must be different from your own wallet/i)).toBeInTheDocument();
  });

  it("passes trimmed title and parsed wei amount to the action once the form is valid", async () => {
    render(<CreateAgreementForm />);
    await fillValidForm();
    await userEvent.click(screen.getByRole("button", { name: "Create agreement" }));

    expect(executeMock).toHaveBeenCalledTimes(1);
    const lastArgs = createAgreementActionArgs[createAgreementActionArgs.length - 1] as {
      title: string;
      client: string;
      amountWei: bigint;
      enabled: boolean;
    };
    expect(lastArgs.title).toBe("Landing page redesign");
    expect(lastArgs.client.toLowerCase()).toBe(CLIENT_ADDRESS.toLowerCase());
    expect(lastArgs.amountWei).toBe(1_500_000_000_000_000_000n);
  });

  it("disables the submit button while a transaction is in flight", () => {
    actionState.state = "awaiting_signature";
    render(<CreateAgreementForm />);
    expect(screen.getByRole("button", { name: "Create agreement" })).toBeDisabled();
  });

  it("redirects to the dashboard once the action succeeds", () => {
    actionState.state = "success";
    render(<CreateAgreementForm />);
    expect(pushMock).toHaveBeenCalledWith("/dashboard");
  });

  it("does not redirect while the action is still in progress", () => {
    actionState.state = "confirming";
    render(<CreateAgreementForm />);
    expect(pushMock).not.toHaveBeenCalled();
  });
});
