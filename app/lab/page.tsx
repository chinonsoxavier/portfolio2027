import type { Metadata } from "next";
import { LabClient } from "./LabClient";

export const metadata: Metadata = {
  title: "Physics Lab Prototype | Chinonso Xavier",
  description:
    "Throwaway Rapier 2D + React Three Fiber prototype: 12 balls, two ramps, one-by-one gate, scroll-scrubbed pre-recorded physics.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LabPage() {
  return <LabClient />;
}
