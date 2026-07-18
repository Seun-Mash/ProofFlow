import type { SVGProps } from "react";
import type { AgreementStatus } from "@/types/agreement";

type IconProps = SVGProps<SVGSVGElement>;

const baseProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function StatusIcon({ status, ...props }: { status: AgreementStatus } & IconProps) {
  if (status === 0) {
    return (
      <svg {...baseProps} {...props}>
        <circle cx="12" cy="12" r="7.5" />
      </svg>
    );
  }
  if (status === 1) {
    return (
      <svg {...baseProps} {...props}>
        <rect x="5.5" y="10" width="13" height="9" rx="2" />
        <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
      </svg>
    );
  }
  if (status === 2) {
    return (
      <svg {...baseProps} {...props}>
        <path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5" />
        <path d="M5 13.5V19h14v-5.5" />
      </svg>
    );
  }
  if (status === 3) {
    return (
      <svg {...baseProps} {...props}>
        <path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5" />
        <path d="M18.5 8.5A7 7 0 0 1 19 12M5.5 15.5A7 7 0 0 1 5 12" />
      </svg>
    );
  }
  if (status === 4) {
    return (
      <svg {...baseProps} {...props}>
        <rect x="5.5" y="10" width="13" height="9" rx="2" />
        <path d="M8.5 10V7.5a3.5 3.5 0 0 1 6.5-1.8" />
        <path d="m9 14.5 2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="m6.4 17.6 11.2-11.2" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <rect x="8" y="8" width="10" height="10" rx="2" />
      <path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M14 5h5v5M19 5l-8 8" />
      <path d="M17 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M5 12h14m-5-5 5 5-5 5" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="m7 7 10 10M17 7 7 17" />
    </svg>
  );
}
