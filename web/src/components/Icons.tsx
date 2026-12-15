import type { SVGProps } from "react";

function make(paths: string[]) {
  return function Icon(props: SVGProps<SVGSVGElement> & { size?: number }) {
    const { size = 18, ...rest } = props;
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...rest}>
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
    );
  };
}

export const IconTimer = make(["M10 2h4", "M12 14l3-3", "M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z"]);
export const IconChart = make(["M3 3v18h18", "M7 15l4-4 3 3 5-6"]);
export const IconTarget = make(["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z", "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"]);
export const IconEyeOff = make(["M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a17 17 0 0 1-3 4.2", "M6.6 6.6C3.6 8.5 2 12 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6", "M2 2l20 20", "M9.9 9.9a3 3 0 0 0 4.2 4.2"]);
export const IconSettings = make(["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"]);
export const IconLogout = make(["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]);
export const IconPlus = make(["M12 5v14", "M5 12h14"]);
export const IconTrash = make(["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6"]);
export const IconRefresh = make(["M21 12a9 9 0 1 1-3-6.7L21 8", "M21 3v5h-5"]);
export const IconChevronLeft = make(["M15 18l-6-6 6-6"]);
export const IconChevronRight = make(["M9 18l6-6-6-6"]);
export const IconChevronUp = make(["M18 15l-6-6-6 6"]);
export const IconX = make(["M18 6L6 18", "M6 6l12 12"]);
export const IconCopy = make(["M9 9h11v11H9z", "M5 15H4V4h11v1"]);
export const IconEdit = make(["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"]);
export const IconCube = make(["M21 16V8l-9-5-9 5v8l9 5 9-5z", "M3.3 7L12 12l8.7-5", "M12 22V12"]);
export const IconBook = make(["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"]);
export const IconPlay = make(["M6 4l14 8-14 8z"]);
export const IconEye = make(["M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"]);
export const IconCheck = make(["M20 6L9 17l-5-5"]);
export const IconDownload = make(["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"]);
export const IconUpload = make(["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"]);
export const IconMenu = make(["M3 12h18", "M3 6h18", "M3 18h18"]);
export const IconBrain = make(["M9.5 2a2.5 2.5 0 0 1 2.5 2.5V20a2 2 0 0 1-4 .3A3 3 0 0 1 4.6 16 3 3 0 0 1 4 10.6 2.5 2.5 0 0 1 7 6.1 2.5 2.5 0 0 1 9.5 2z", "M14.5 2A2.5 2.5 0 0 0 12 4.5V20a2 2 0 0 0 4 .3 3 3 0 0 0 3.4-4.3 3 3 0 0 0 .6-5.4A2.5 2.5 0 0 0 17 6.1 2.5 2.5 0 0 0 14.5 2z"]);
export const IconHome = make(["M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"]);
