/** All built-in 3D activities, by course. */
import { ENGLISH1_ACTIVITIES } from "./english1";
import { MATHS2_ACTIVITIES } from "./maths2";
import { MATHS3_ACTIVITIES } from "./maths3";
import { MATHS4_ACTIVITIES } from "./maths4";
import { MATHS5_ACTIVITIES } from "./maths5";
import { MATHS6_ACTIVITIES } from "./maths6";
import { MATHS7_ACTIVITIES } from "./maths7";
import { MATHS8_ACTIVITIES } from "./maths8";
import { MATHS9_ACTIVITIES } from "./maths9";
import { MATHS10_ACTIVITIES } from "./maths10";
import { PDL5_ACTIVITIES } from "./pdl5";
import { SCI6_ACTIVITIES } from "./sci6";
import { SCI7_ACTIVITIES } from "./sci7";
import { SCI8_ACTIVITIES } from "./sci8";
import { SCI9_ACTIVITIES } from "./sci9";
import { SCI10_ACTIVITIES } from "./sci10";
import { MATHS1_ACTIVITIES } from "./maths1";
import { VOC6_ACTIVITIES } from "./voc6";
import { WORK3_ACTIVITIES } from "./work3";
import { WORK4_ACTIVITIES } from "./work4";
import type { Activity3D } from "./types";

export const ACTIVITIES_3D: Activity3D[] = [...ENGLISH1_ACTIVITIES, ...MATHS2_ACTIVITIES, ...MATHS3_ACTIVITIES, ...WORK3_ACTIVITIES, ...MATHS4_ACTIVITIES, ...WORK4_ACTIVITIES, ...MATHS5_ACTIVITIES, ...PDL5_ACTIVITIES, ...MATHS6_ACTIVITIES, ...SCI6_ACTIVITIES, ...VOC6_ACTIVITIES, ...MATHS7_ACTIVITIES, ...SCI7_ACTIVITIES, ...MATHS8_ACTIVITIES, ...SCI8_ACTIVITIES, ...MATHS9_ACTIVITIES, ...SCI9_ACTIVITIES, ...MATHS10_ACTIVITIES, ...SCI10_ACTIVITIES, ...MATHS1_ACTIVITIES];

export function getActivity3D(key: string | null | undefined): Activity3D | null {
  return ACTIVITIES_3D.find((a) => a.key === key) ?? null;
}
