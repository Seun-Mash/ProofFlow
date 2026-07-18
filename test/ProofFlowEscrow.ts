import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-network-helpers";

describe("ProofFlowEscrow", function () {
  async function fixture() {
    const [freelancer, client, other] = await ethers.getSigners();
    const escrow: any = await ethers.deployContract("ProofFlowEscrow");
    await escrow.waitForDeployment();
    const amount = ethers.parseEther("1");
    const deadline = (await time.latest()) + 86400;
    async function create(signer = freelancer) {
      return escrow
        .connect(signer)
        .createAgreement("Project", client.address, amount, deadline);
    }
    async function funded() {
      await create();
      await escrow.connect(client).fundAgreement(0, { value: amount });
    }
    async function submitted() {
      await funded();
      await escrow.connect(freelancer).submitWork(0, "ipfs://delivery");
    }
    return {
      escrow,
      freelancer,
      client,
      other,
      amount,
      deadline,
      create,
      funded,
      submitted,
    };
  }
  it("creates and emits", async () => {
    const x = await loadFixture(fixture);
    await expect(x.create())
      .to.emit(x.escrow, "AgreementCreated")
      .withArgs(
        0,
        x.freelancer.address,
        x.client.address,
        x.amount,
        x.deadline,
      );
  });
  it("assigns sequential IDs", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await x.create();
    expect(await x.escrow.getAgreementCount()).eq(2);
    expect((await x.escrow.getAgreement(1)).id).eq(1);
  });
  it("stores parties, amount, and deadline", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    const a = await x.escrow.getAgreement(0);
    expect(a.freelancer).eq(x.freelancer.address);
    expect(a.client).eq(x.client.address);
    expect(a.amount).eq(x.amount);
    expect(a.deadline).eq(x.deadline);
  });
  it("rejects zero client", async () => {
    const x = await loadFixture(fixture);
    await expect(
      x.escrow.createAgreement("x", ethers.ZeroAddress, 1, x.deadline),
    ).revertedWithCustomError(x.escrow, "ZeroAddress");
  });
  it("rejects zero amount", async () => {
    const x = await loadFixture(fixture);
    await expect(
      x.escrow.createAgreement("x", x.client.address, 0, x.deadline),
    ).revertedWithCustomError(x.escrow, "InvalidAmount");
  });
  it("rejects past deadline", async () => {
    const x = await loadFixture(fixture);
    await expect(
      x.escrow.createAgreement("x", x.client.address, 1, 1),
    ).revertedWithCustomError(x.escrow, "InvalidDeadline");
  });
  it("rejects self dealing", async () => {
    const x = await loadFixture(fixture);
    await expect(
      x.escrow.createAgreement("x", x.freelancer.address, 1, x.deadline),
    ).revertedWithCustomError(x.escrow, "SelfDealingNotAllowed");
  });
  it("validates title lengths", async () => {
    const x = await loadFixture(fixture);
    await expect(
      x.escrow.createAgreement("", x.client.address, 1, x.deadline),
    ).revertedWithCustomError(x.escrow, "InvalidStringLength");
    await expect(
      x.escrow.createAgreement(
        "x".repeat(101),
        x.client.address,
        1,
        x.deadline,
      ),
    ).revertedWithCustomError(x.escrow, "InvalidStringLength");
  });
  it("funds exactly once", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(
      x.escrow.connect(x.client).fundAgreement(0, { value: x.amount }),
    ).to.emit(x.escrow, "AgreementFunded");
    expect((await x.escrow.getAgreement(0)).status).eq(1);
    await expect(
      x.escrow.connect(x.client).fundAgreement(0, { value: x.amount }),
    ).revertedWithCustomError(x.escrow, "InvalidState");
  });
  it("rejects unauthorized funding", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(
      x.escrow.connect(x.other).fundAgreement(0, { value: x.amount }),
    ).revertedWithCustomError(x.escrow, "NotClient");
  });
  it("rejects incorrect funding", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(
      x.escrow.connect(x.client).fundAgreement(0, { value: x.amount - 1n }),
    ).revertedWithCustomError(x.escrow, "IncorrectPayment");
  });
  it("rejects submission before funding", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(x.escrow.submitWork(0, "x")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
  });
  it("rejects unauthorized submission", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(
      x.escrow.connect(x.other).submitWork(0, "x"),
    ).revertedWithCustomError(x.escrow, "NotFreelancer");
  });
  it("validates delivery references", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(x.escrow.submitWork(0, "")).revertedWithCustomError(
      x.escrow,
      "InvalidStringLength",
    );
    await expect(
      x.escrow.submitWork(0, "x".repeat(257)),
    ).revertedWithCustomError(x.escrow, "InvalidStringLength");
  });
  it("submits work", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(x.escrow.submitWork(0, "ipfs://d")).to.emit(
      x.escrow,
      "WorkSubmitted",
    );
    expect((await x.escrow.getAgreement(0)).status).eq(2);
  });
  it("rejects unauthorized revision", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await expect(
      x.escrow.connect(x.other).requestRevision(0, "x"),
    ).revertedWithCustomError(x.escrow, "NotClient");
  });
  it("rejects revision in invalid state", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(
      x.escrow.connect(x.client).requestRevision(0, "x"),
    ).revertedWithCustomError(x.escrow, "InvalidState");
  });
  it("requests revision", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await expect(
      x.escrow.connect(x.client).requestRevision(0, "ipfs://r"),
    ).to.emit(x.escrow, "RevisionRequested");
    expect((await x.escrow.getAgreement(0)).status).eq(3);
  });
  it("rejects invalid revision reference", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await expect(
      x.escrow.connect(x.client).requestRevision(0, ""),
    ).revertedWithCustomError(x.escrow, "InvalidStringLength");
  });
  it("rejects unauthorized resubmission", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await x.escrow.connect(x.client).requestRevision(0, "r");
    await expect(
      x.escrow.connect(x.other).resubmitWork(0, "d"),
    ).revertedWithCustomError(x.escrow, "NotFreelancer");
  });
  it("resubmits and permits repeated loops", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    for (let i = 0; i < 2; i++) {
      await x.escrow.connect(x.client).requestRevision(0, `r${i}`);
      await expect(x.escrow.resubmitWork(0, `d${i}`)).to.emit(
        x.escrow,
        "WorkResubmitted",
      );
    }
    expect((await x.escrow.getAgreement(0)).deliveryURI).eq("d1");
  });
  it("rejects resubmission outside RevisionRequested", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await expect(x.escrow.resubmitWork(0, "d")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
  });
  it("rejects approval before submission", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(
      x.escrow.connect(x.client).approveAndRelease(0),
    ).revertedWithCustomError(x.escrow, "InvalidState");
  });
  it("rejects unauthorized approval", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await expect(
      x.escrow.connect(x.other).approveAndRelease(0),
    ).revertedWithCustomError(x.escrow, "NotClient");
  });
  it("approves, releases, and changes balances", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    const before = await ethers.provider.getBalance(x.freelancer);
    await expect(x.escrow.connect(x.client).approveAndRelease(0))
      .to.emit(x.escrow, "AgreementCompleted")
      .and.to.emit(x.escrow, "PaymentReleased");
    expect((await x.escrow.getAgreement(0)).status).eq(4);
    expect(await ethers.provider.getBalance(x.escrow)).eq(0);
    expect(await ethers.provider.getBalance(x.freelancer)).eq(
      before + x.amount,
    );
  });
  it("prevents duplicate approval and release", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await x.escrow.connect(x.client).approveAndRelease(0);
    await expect(
      x.escrow.connect(x.client).approveAndRelease(0),
    ).revertedWithCustomError(x.escrow, "InvalidState");
  });
  it("defers rejected payment and later withdraws once", async () => {
    const x = await loadFixture(fixture);
    const receiver = await ethers.deployContract("DeferredReceiver");
    await receiver.create(x.escrow, x.client.address, x.amount, x.deadline);
    await x.escrow.connect(x.client).fundAgreement(0, { value: x.amount });
    await receiver.submit();
    await expect(x.escrow.connect(x.client).approveAndRelease(0)).to.emit(
      x.escrow,
      "PaymentDeferred",
    );
    expect((await x.escrow.getAgreement(0)).status).eq(4);
    expect(await x.escrow.withdrawable(receiver)).eq(x.amount);
    expect(await ethers.provider.getBalance(x.escrow)).eq(x.amount);
    await receiver.setAccept(true);
    await receiver.withdraw();
    expect(await x.escrow.withdrawable(receiver)).eq(0);
    await expect(receiver.withdraw()).revertedWithCustomError(
      x.escrow,
      "NothingToWithdraw",
    );
  });
  it("rejects empty withdrawal", async () => {
    const x = await loadFixture(fixture);
    await expect(x.escrow.withdrawPayment()).revertedWithCustomError(
      x.escrow,
      "NothingToWithdraw",
    );
  });
  it("cancels unfunded agreement", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(x.escrow.cancelUnfundedAgreement(0)).to.emit(
      x.escrow,
      "AgreementCancelled",
    );
    expect((await x.escrow.getAgreement(0)).status).eq(5);
  });
  it("rejects cancellation by client and unrelated wallet", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await expect(
      x.escrow.connect(x.client).cancelUnfundedAgreement(0),
    ).revertedWithCustomError(x.escrow, "NotFreelancer");
    await expect(
      x.escrow.connect(x.other).cancelUnfundedAgreement(0),
    ).revertedWithCustomError(x.escrow, "NotFreelancer");
  });
  it("rejects cancellation after funding", async () => {
    const x = await loadFixture(fixture);
    await x.funded();
    await expect(x.escrow.cancelUnfundedAgreement(0)).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
  });
  it("makes cancelled agreements immutable", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await x.escrow.cancelUnfundedAgreement(0);
    await expect(
      x.escrow.connect(x.client).fundAgreement(0, { value: x.amount }),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.submitWork(0, "d")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
    await expect(
      x.escrow.connect(x.client).requestRevision(0, "r"),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.resubmitWork(0, "d")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
    await expect(
      x.escrow.connect(x.client).approveAndRelease(0),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.cancelUnfundedAgreement(0)).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
  });
  it("makes completed agreements immutable", async () => {
    const x = await loadFixture(fixture);
    await x.submitted();
    await x.escrow.connect(x.client).approveAndRelease(0);
    await expect(
      x.escrow.connect(x.client).fundAgreement(0, { value: x.amount }),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.submitWork(0, "d")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
    await expect(
      x.escrow.connect(x.client).requestRevision(0, "r"),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.resubmitWork(0, "d")).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
    await expect(
      x.escrow.connect(x.client).approveAndRelease(0),
    ).revertedWithCustomError(x.escrow, "InvalidState");
    await expect(x.escrow.cancelUnfundedAgreement(0)).revertedWithCustomError(
      x.escrow,
      "InvalidState",
    );
  });
  it("rejects invalid IDs in every entry path", async () => {
    const x = await loadFixture(fixture);
    await expect(x.escrow.getAgreement(99)).revertedWithCustomError(
      x.escrow,
      "InvalidAgreementId",
    );
    await expect(
      x.escrow.connect(x.client).fundAgreement(99),
    ).revertedWithCustomError(x.escrow, "InvalidAgreementId");
    await expect(x.escrow.submitWork(99, "x")).revertedWithCustomError(
      x.escrow,
      "InvalidAgreementId",
    );
    await expect(
      x.escrow.connect(x.client).requestRevision(99, "x"),
    ).revertedWithCustomError(x.escrow, "InvalidAgreementId");
    await expect(x.escrow.resubmitWork(99, "x")).revertedWithCustomError(
      x.escrow,
      "InvalidAgreementId",
    );
    await expect(
      x.escrow.connect(x.client).approveAndRelease(99),
    ).revertedWithCustomError(x.escrow, "InvalidAgreementId");
    await expect(x.escrow.cancelUnfundedAgreement(99)).revertedWithCustomError(
      x.escrow,
      "InvalidAgreementId",
    );
  });
  it("indexes IDs by freelancer and client", async () => {
    const x = await loadFixture(fixture);
    await x.create();
    await x.create();
    expect(await x.escrow.getFreelancerAgreementIds(x.freelancer)).deep.eq([
      0n,
      1n,
    ]);
    expect(await x.escrow.getClientAgreementIds(x.client)).deep.eq([0n, 1n]);
  });
  it("blocks release reentrancy", async () => {
    const x = await loadFixture(fixture);
    const attacker = await ethers.deployContract("ReentrantReceiver");
    await attacker.create(x.escrow, x.client.address, x.amount, x.deadline);
    await x.escrow.connect(x.client).fundAgreement(0, { value: x.amount });
    await attacker.submit();
    await x.escrow.connect(x.client).approveAndRelease(0);
    expect(await attacker.blocked()).eq(true);
    expect(await ethers.provider.getBalance(x.escrow)).eq(0);
  });
});
