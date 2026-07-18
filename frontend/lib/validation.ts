import { isAddress } from "viem";

export interface FieldValidation {
  valid: boolean;
  message?: string;
}

const ok: FieldValidation = { valid: true };

export function validateProjectTitle(title: string): FieldValidation {
  const trimmed = title.trim();
  if (trimmed.length === 0) return { valid: false, message: "Project title is required." };
  if (trimmed.length > 100) return { valid: false, message: "Project title must be 100 characters or fewer." };
  return ok;
}

export function validateClientAddress(address: string, freelancerAddress?: string): FieldValidation {
  if (!address.trim()) return { valid: false, message: "Client wallet address is required." };
  if (!isAddress(address.trim())) return { valid: false, message: "Enter a valid wallet address." };
  if (freelancerAddress && address.trim().toLowerCase() === freelancerAddress.toLowerCase()) {
    return { valid: false, message: "The client address must be different from your own wallet." };
  }
  return ok;
}

export function validateAmount(amountInput: string): FieldValidation {
  const trimmed = amountInput.trim();
  if (!trimmed) return { valid: false, message: "Milestone amount is required." };
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return { valid: false, message: "Enter a positive number." };
  if (Number(trimmed) <= 0) return { valid: false, message: "Amount must be greater than zero." };
  const decimals = trimmed.split(".")[1];
  if (decimals && decimals.length > 18) {
    return { valid: false, message: "Amount has too many decimal places." };
  }
  return ok;
}

export function validateDeadline(deadlineInput: string): FieldValidation {
  if (!deadlineInput) return { valid: false, message: "Deadline is required." };
  const date = new Date(deadlineInput);
  if (Number.isNaN(date.getTime())) return { valid: false, message: "Enter a valid date." };
  if (date.getTime() <= Date.now()) return { valid: false, message: "Deadline must be in the future." };
  return ok;
}

export function validateDeliveryReference(value: string): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, message: "Delivery reference is required." };
  if (trimmed.length > 256) return { valid: false, message: "Delivery reference must be 256 characters or fewer." };
  return ok;
}

export function validateRevisionReference(value: string): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, message: "Revision reference is required." };
  if (trimmed.length > 256) return { valid: false, message: "Revision reference must be 256 characters or fewer." };
  return ok;
}
